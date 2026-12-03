import type { HttpContext } from '@adonisjs/core/http'
import { schema } from '@adonisjs/validator'
import BasePaymentService from '#services/payments/base_payment_service'
import { inject } from '@adonisjs/core'
import { appUrl } from '#config/app'
import {
  convertAmountToMainUnit,
  convertAmountToMinorUnit,
  generatePaymentReference,
  naira_ISO_4217_Code,
} from '#helpers/payment_helper'
import db from '@adonisjs/lucid/services/db'
import Transaction, {
  TransactionCategoriesEnum,
  TransactionStatusesEnum,
  TransactionTypesEnum,
} from '#models/transaction'
import { rules } from '#helpers/validator_rules'
import Wallet from '#models/wallet'
import app from '@adonisjs/core/services/app'
import User, { UserRolesEnum } from '#models/user'
import { AccessToken } from '@adonisjs/auth/access_tokens'
import env from '#start/env'
import router from '@adonisjs/core/services/router'

@inject()
export default class WalletsController {
  constructor(protected paymentService: BasePaymentService) {}

  /**
   * Initialize wallet topup.
   *
   * `POST /api/v1/wallets/topup/initialize`
   */
  public async initializeTopup({ request, response, auth }: HttpContext) {
    const user = auth.user!

    const { amount: amountInMainUnit, callback_url: callbackUrl } = await request.validate({
      schema: schema.create({
        amount: schema.number([rules.range(100, 1_000_000)]), // IMPORTANT: Ensure that amount must not be less than 100, otherwise Paystack provider quirks...
        callback_url: schema.string([rules.trim(), rules.stripTags()]),
      }),
      messages: {
        'amount.required': 'Amount is required.',
        'amount.number': 'Amount must be a number.',
        'amount.range': 'Amount must be between 100 and 1,000,000.',
        'callback_url.required': 'Callback URL is required.',
      },
    })

    // Validate the callback_url
    const parsedUrl = new URL(callbackUrl)

    const allowedPaymentCallbackOrigins = env
      .get('ALLOWED_PAYMENT_CALLBACK_ORIGINS')
      .split(',')
      .map((origin) => origin.trim())

    if (!allowedPaymentCallbackOrigins.includes(parsedUrl.origin)) {
      return response.badRequest({ error: 'Invalid callback URL domain.' })
    }

    const ownerId = await getOwnerId(user)

    if (!ownerId) {
      return response.badRequest({ error: 'No profile found for the user.' })
    }

    const walletId = (await Wallet.query().select('id').where('owner_id', ownerId).first())?.id

    if (!walletId) {
      return response.notFound({ error: 'No wallet found for the user.' })
    }

    const email =
      user.email ||
      `${user.role}.${user.phone_number}@${app.inTest || app.inDev ? 'localhost.com' : new URL(appUrl).hostname}`

    const ref = generatePaymentReference()

    const amountInMinorUnit = convertAmountToMinorUnit(amountInMainUnit)

    await Transaction.create({
      category: TransactionCategoriesEnum.Topup,
      type: TransactionTypesEnum.Credit,
      status: TransactionStatusesEnum.Pending,
      reference: ref,
      wallet_id: walletId,
      amount: amountInMinorUnit,
      provider: this.paymentService.providerName,
    })

    const { data } = await this.paymentService.initializeWalletTopup({
      email,
      amount: amountInMinorUnit,
      walletId,
      reference: ref,
      callbackUrl,
    })

    const { access_code: accessCode, authorization_url: authorizationUrl, reference } = data

    return response.ok({
      message: 'Wallet topup initialized successfully.',
      data: {
        access_code: accessCode,
        authorization_url: authorizationUrl,
        reference,
      },
    })
  }

  /**
   * Verify wallet topup.
   *
   * `GET /api/v1/wallets/topup/verify`
   */
  public async verifyTopup({ request, response, auth, logger }: HttpContext) {
    const { reference } = await request.validate({
      schema: schema.create({
        reference: schema.string([rules.trim(), rules.stripTags()]),
      }),
      messages: {
        'reference.required': 'Reference is required.',
      },
      data: request.qs(),
    })

    const ownerId = await getOwnerId(auth.user!)

    if (!ownerId) {
      return response.badRequest({ error: 'No profile found for the user.' })
    }

    const wallet = await Wallet.query()
      .select(['id', 'balance'])
      .where({ owner_id: ownerId })
      .first()

    if (!wallet) {
      return response.notFound({ error: 'No wallet found for the user.' })
    }

    const { response: providerResponse } = await this.paymentService.verifyWalletTopup({
      reference,
    })

    const paymentProviderName = this.paymentService.providerName

    const result = await db.transaction(async (trx) => {
      const transaction = await Transaction.query({ client: trx })
        .select(['id', 'reference', 'status', 'amount'])
        .where({ reference })
        .forUpdate() // Lock row to prevent race conditions
        .first()

      if (!transaction) {
        const errorMessage = 'Transaction not found for the reference.'

        logger.error(
          { paymentProviderName, reference },
          `[WalletsController.verifyTopup -> ${paymentProviderName}] ${errorMessage}`
        )

        return { errorMessage, statusCode: 404 }
      }

      // Ensure this operation is idempotent
      if (transaction.status === TransactionStatusesEnum.Completed) {
        return {
          successMessage: 'Wallet topup already completed.',
          statusCode: 200,
          amount: transaction.amount,
        }
      }

      const providerResponseAmount = Number(providerResponse.data.amount)
      const expectedAmount = Number(transaction.amount)

      if (providerResponseAmount !== expectedAmount) {
        logger.error(
          { paymentProviderName, providerResponseAmount, expectedAmount, reference },
          `[WalletsController.verifyTopup -> ${paymentProviderName}] Amount mismatch detected!`
        )

        return {
          errorMessage: 'Transaction verification failed due to amount mismatch.',
          statusCode: 400,
        }
      }

      const providerResponseDataStatus = providerResponse.data.status

      if (providerResponseDataStatus === 'success') {
        if (transaction.status === TransactionStatusesEnum.Expired) {
          logger.warn(
            {
              transactionId: transaction.id,
              walletId: wallet.id,
              paymentProviderName,
              reference: transaction.reference,
              previousStatus: transaction.status,
            },
            `[WalletsController.verifyTopup] Late verification: Marking an expired transaction as completed.`
          )
        }

        await transaction
          .useTransaction(trx)
          .merge({ status: TransactionStatusesEnum.Completed })
          .save()

        // await wallet
        //   .useTransaction(trx)
        //   // // Lock row to prevent race conditions
        //   .lockForUpdate(async (freshWalletInstance) => {
        //     await freshWalletInstance
        //       .merge({ balance: Number(freshWalletInstance.balance) + expectedAmount })
        //       .save()
        //   })
        // OR

        // The db `increment` automatically handles row-level write lock on the wallet
        await trx.from('wallets').where({ id: wallet.id }).increment('balance', expectedAmount)

        logger.info(
          { paymentProviderName, reference, walletId: wallet.id, amount: expectedAmount },
          '[WalletsController.verifyTopup] Wallet credited successfully via verification endpoint.'
        )

        /**@todo: try catch here */
      } else {
        /**
         * CRITICAL: Do not explicitly mark the transaction as failed even if the provider response is 'failed'.
         * Because the provider may allow for retry on the interface.
         *
         * Use a background job to mark as `expired` any transaction that
         * is pending for more than 48 hours.
         */
        logger.warn(
          {
            paymentProviderName,
            reference,
            walletId: wallet.id,
            amount: expectedAmount,
            providerResponseDataStatus,
          },
          '[WalletsController.verifyTopup] Transaction not successful yet.'
        )
      }

      await transaction.refresh()

      return transaction
    })

    if ('errorMessage' in result) {
      return response.status(result.statusCode).json({ error: result.errorMessage })
    }

    if ('successMessage' in result) {
      return response.status(result.statusCode).json({
        message: result.successMessage,
        data: {
          status: TransactionStatusesEnum.Completed,
          amount: convertAmountToMainUnit(Number(result.amount)),
        },
      })
    }

    const transaction = result

    return response.ok({
      message: `Wallet topup processed with status: ${transaction.status}.`,
      data: {
        status: transaction.status,
        amount: convertAmountToMainUnit(Number(transaction.amount)),
      },
    })
  }

  /**
   * View wallet balance.
   *
   * `GET /api/v1/wallets/me`
   */
  public async viewWalletBalance({ response, auth }: HttpContext) {
    const ownerId = await getOwnerId(auth.user!)

    if (!ownerId) {
      return response.badRequest({ error: 'No profile found for the user.' })
    }

    const wallet = await Wallet.query()
      .select(['id', 'balance', 'locked_balance'])
      .where({ owner_id: ownerId })
      .first()

    if (!wallet) {
      return response.notFound({ error: 'No wallet found for the user.' })
    }

    return response.ok({
      message: 'Wallet balance retrieved successfully.',
      data: {
        id: wallet.id,
        currency: naira_ISO_4217_Code,
        balance: convertAmountToMainUnit(Number(wallet.balance)),
        locked_balance: convertAmountToMainUnit(Number(wallet.locked_balance)),
        available_balance: convertAmountToMainUnit(wallet.availableBalance),
        links: {
          initialize_topup: {
            method: 'POST',
            href: router.makeUrl('api.v1.wallets.topup.initialize'),
          },
        },
      },
    })
  }
}

async function getOwnerId(
  user: User & {
    currentAccessToken: AccessToken
  }
) {
  if (user.role === UserRolesEnum.Farmer) {
    await user.load('farmerProfile', (farmerProfileQuery) => {
      farmerProfileQuery.select('id')
    })

    return user.farmerProfile?.id
  }
  if (user.role === UserRolesEnum.AgroDealer) {
    await user.load('agroDealerProfile', (agroDealerProfileQuery) => {
      agroDealerProfileQuery.select('id')
    })

    return user.agroDealerProfile?.id
  }
}
