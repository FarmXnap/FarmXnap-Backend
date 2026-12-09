# FarmXnap API

## Base URL

Base URL:
The Base URL for all requests is:
`https://farmxnap.onrender.com` [!deprecated]

API Prefix: All endpoints must be prefixed with `/api/v1` before making requests.

The endpoints are **HATEOAS-compliant** i.e relevant action links are returned in the responses.

All HATEOAS href fields returned in response bodies are root-relative (e.g. `/api/v1/auth/login_verify`) and should be appended directly to the Base URL.

### **Authentication**

The API uses **Opaque Access Tokens (OAT)**.

- All protected routes require an `Authorization` header.
- Format: `Authorization: Bearer <token>`

---

### **1. User Initialization**

Initialize a new user and get OTP for verification.

- **Endpoint:** `POST /users`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "phone_number": "8012345678"
}
```

**Success Response (201 Created):**

JSON

```json
{
  "message": "OTP sent to your phone number.",
  "data": {
    "token": "oat_NQ.Yk15TkJZV3J...",
    "user": {
      "id": "hbj6l649zdfw0jc425yu5d9y",
      "phone_number": "8012345678"
    },
    "OTP": "345097",
    "links": {
      "create_farmer_profile": {
        "method": "POST",
        "href": "/api/v1/users/hbj6l649zdfw0jc425yu5d9y/farmer_profiles"
      },
      "create_agro_dealer_profile": {
        "method": "POST",
        "href": "/api/v1/users/hbj6l649zdfw0jc425yu5d9y/agro_dealer_profiles"
      }
    }
  }
}
```

### **Frontend Implementation Note**

> For this demo, no real OTP is sent to the phone number. Instead the backend returns the OTP in the response. The client is expected to autofill it in during verification, for ease of demo.

**Error Responses**

422 (Unprocessable Entity)

```json
{
  "errors": [
    "Phone Number is required.",
    "Phone Number is not valid.",
    "Phone Number must be 10 digits."
  ]
}
```

400 (Bad Request)

```json
{
  "error": "Phone Number already in use for a profile."
}
```

---

### **2. Farmer Registration**

Create a new farmer profile account. The OTP is verified here.

- **Endpoint:** `POST /users/:user_id/farmer_profiles`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "otp": "345097",
  "transaction_pin": "1234",
  "first_name": "Deborah",
  "last_name": "Okeke",
  "state": "My State",
  "lga": "lga",
  "address": "1, Carter Street, Lagos",
  "primary_crop": "Plantain"
}
```

**Success Response (201 Created):**

JSON

```json
{
  "message": "You have successfully registered as a farmer.",
  "data": {
    "token": "oat_NQ.Yk15TkJZV3J...",
    "user": {
      "id": "hbj6l649zdfw0jc425yu5d9y",
      "role": "farmer"
    },
    "farmerProfile": {
      "id": "x08f79tom3cvy2lvl30lxs52"
    },
    "links": {
      "view": {
        "method": "GET",
        "href": "/api/v1/users/hbj6l649zdfw0jc425yu5d9y/farmer_profiles/x08f79tom3cvy2lvl30lxs52"
      }
    }
  }
}
```

### **Frontend Implementation Note**

> [!IMPORTANT]
>
> For automatic login after registration, please store the `token` in `localStorage` or a secure state manager. Ensure all subsequent requests include the `Bearer` prefix in the headers. The token does not expire for 30 days.
> The user's `role` is returned in the response. The client should use this role to redirect to the appropriate dashboard (Farmer or AgroDealer).

**Error Responses**

404 (Not Found)

```json
{
  "error": "User not found."
}
```

422 (Unprocessable Entity)

```json
{
  "errors": [
    "OTP is required.",
    "Transaction Pin is required.",
    "Transaction Pin must be 4 digits.",
    "Full Name is required.",
    "State is required.",
    "Primary Crop is required."
  ]
}
```

400 (Bad Request)

```json
{
  "error": "OTP is incorrect."
}
```

---

### **3. AgroDealer Registration**

Create a new agro-dealer profile account. The OTP is verified here.

### **Frontend Implementation Note**

> The client is expected to have called the "List Banks" endpoint to populate the bank selection options for the user. The endpoint returns "name", "code" etc.

> For better UX, the client should also call the "Verify Bank Account" endpoint as soon as the user inputs their account number, and display the verified account name returned for the user.

- **Endpoint:** `POST /users/:user_id/agro_dealer_profiles`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "otp": "345097",
  "transaction_pin": "1234",
  "business_name": "Test Enterprise",
  "business_address": "1, Allen Avenue, Ikeja",
  "state": "My State",
  "lga": "lga",
  "cac_registration_number": "RC-123456",
  "bank_code": "011", // Supply the code that corresponds to the bank name the user selects.
  "bank_account_number": "3083813866"
}
```

**Success Response (201 Created):**

JSON

```json
{
  "message": "You have successfully registered as an agro-dealer.",
  "data": {
    "token": "oat_NQ.Yk15TkJZV3J...",
    "user": {
      "id": "hbj6l649zdfw0jc425yu5d9y",
      "role": "agrodealer"
    },
    "agroDealerProfile": {
      "id": "hbj6l649zdfw0jc425yu5d9y"
    },
    "links": {
      "view": {
        "method": "GET",
        "href": "/api/v1/users/hbj6l649zdfw0jc425yu5d9y/agro_dealer_profiles/hbj6l649zdfw0jc425yu5d9y"
      }
    }
  }
}
```

### **Frontend Implementation Note**

> [!IMPORTANT]
>
> For automatic login after registration, please store the `token` in `localStorage` or a secure state manager. Ensure all subsequent requests include the `Bearer` prefix in the headers. The token does not expire for 30 days.
> The user's `role` is returned in the response. The client should use this role to redirect to the appropriate dashboard (Farmer or AgroDealer).

**Error Responses**

404 (Not Found)

```json
{
  "error": "User not found."
}
```

422 (Unprocessable Entity)

```json
{
  "errors": [
    "OTP is required.",
    "Transaction Pin is required.",
    "Transaction Pin must be 4 digits.",
    "Business Name is required.",
    "CAC Registration Number is required.",
    "Business Address is required.",
    "Bank is required.",
    "Account Number is required.",
    "Account Number must be 10 digits.",
    "State is required."
  ]
}
```

400 (Bad Request)

```json
{
  "error": "OTP is incorrect."
}
```

### **4. List Banks**

List banks

- **Endpoint:** `GET /banks`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Success Response (200 OK):**

JSON

```json
{
  "data": [
    {
      "id": 879,
      "name": "78 Finance Company Ltd",
      "slug": "78-finance-company-ltd-ng",
      "code": "40195",
      "longCode": "110072",
      "active": true,
      "country": "Nigeria",
      "currency": "NGN",
      "type": "nuban"
    }
    // ...
  ]
}
```

### **5. Verify Bank Account**

Verify a bank account number

- **Endpoint:** `POST /banks/verify`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "bank_code": "011", // Supply the code that corresponds to the bank name the user selects.
  "bank_account_number": "3083813866"
}
```

**Success Response (200 OK):**

JSON

```json
{
  "data": {
    "account_name": "OKEKE DEBORAH UCHECHUKWU",
    "account_number": "3083813866"
  }
}
```

**Error Responses**

422 (Unprocessable Entity)

```json
{
  "errors": [
    "Bank Code is required.",
    "Bank Account Number is required.",
    "Bank Account Number must be 10 digits.",
    "Bank Account Verification failed. Ensure the account number and bank are correct."
  ]
}
```

502 (Bad Gateway)

```json
{
  "error": "We could not verify your bank account. Please try again later."
}
```

### **6 Login Request**

Request an OTP for an existing user to log back in.

- **Endpoint:** `POST /auth/login_request`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "phone_number": "8012345678"
}
```

**Success Response (200 OK):**

JSON

```json
{
  "message": "OTP sent to your phone number",
  "data": {
    "OTP": "123456",
    "links": {
      "verify_login": {
        "method": "POST",
        "href": "/api/v1/auth/login_verify"
      }
    }
  }
}
```

**Error Responses**

422 (Unprocessable Entity)

```json
{
  "errors": ["Phone Number is required.", "Phone Number is not valid."]
}
```

404 (Not Found)

```json
{
  "error": "User not found. Complete your profile registration."
}
```

### **7. Login Verify**

Verify the OTP and receive a fresh session token.

- **Endpoint:** `POST /auth/login_verify`
- **Auth Required:** No
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "phone_number": "8012345678",
  "otp": "123456"
}
```

**Success Response (200 OK):**

JSON

```json
{
  "message": "Login successful.",
  "data": {
    "token": "oat_abc123...",
    "user": {
      "id": "clx1234567890abcdefg",
      "role": "farmer",
      "phone_number": "8012345678"
    },
    "profile": {
      "id": "x08f79tom3cvy2lvl30lxs52"
    }
  }
}
```

**Error Responses**

422 (Unprocessable Entity)

```json
{
  "errors": ["Phone Number is required.", "Phone Number is not valid.", "OTP is required."]
}
```

401 (Unauthorized)

```json
{
  "error": "Invalid phone number or OTP."
}
```

404 (Not Found)

```json
{
  "error": "User not found. Complete your profile registration."
}
```

### **8. Logout**

Invalidate the current session token.

- **Endpoint:** `POST /auth/logout`
- **Auth Required:** Yes

**Success Response (200 OK):**

JSON

```json
{
  "message": "Logout successful."
}
```

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

### **Frontend Implementation Note**

[!IMPORTANT]

> Auth Flow: For the demo, OTPs are returned in the API response. Autofill these for a smoother flow.

> Token Persistence: Store the token in localStorage or a secure cookie. If any request returns a 401 Unauthorized, clear the storage and redirect the user to the Phone Number screen.

---

### **9. Show a Farmer Profile**

Show a farmer profile.

- **Endpoint:** `GET /users/:user_id/farmer_profiles/:id`
- **Auth Required:** Yes
- **Authorization:** `farmer` role
- **Content-Type:** `application/json`

**Success Response (200 OK):**

```json
{
  "data": {
    "id": "zrqwoufihdhskwngo2kqgo6c",
    "role": "farmer",
    "phone_number": "8012344689",
    "farmerProfile": {
      "id": "x08f79tom3cvy2lvl30lxs52",
      "user_id": "zrqwoufihdhskwngo2kqgo6c",
      "full_name": "Martins Oke",
      "state": "Zamfara",
      "lga": "Gusau LG",
      "address": "321 Salvatore Path",
      "primary_crop": "Maize",
      "bvn": null,
      "bank_name": null,
      "bank_account_number": null,
      "bank_account_name": null,
      "is_verified": false,
      "created_at": "2026-03-26T19:16:39.247+00:00",
      "updated_at": "2026-03-26T19:16:39.247+00:00"
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

403 (Forbidden)

```json
{
  "error": "You are not authorized to view this profile.'"
}
```

### **10. Show an AgroDealer Profile**

Show an agro-dealer profile.

- **Endpoint:** `GET /users/:user_id/agro_dealer_profiles/:id`
- **Auth Required:** Yes
- **Authorization:** `agro_dealer` role
- **Content-Type:** `application/json`

**Success Response (200 OK):**

```json
{
  "data": {
    "id": "j5yb3da3d5syyss6loaioinz",
    "role": "agrodealer",
    "phone_number": "8012344689",
    "agroDealerProfile": {
      "id": "h4zz268z6ff0l8zsosceiftl",
      "user_id": "j5yb3da3d5syyss6loaioinz",
      "cac_registration_number": "nihil",
      "business_name": "Hudson, Jacobi and Runte",
      "business_address": "6070 County Line Road",
      "state": "Anambra",
      "lga": "Nnewi-North",
      "bank_name": "Feeney, Bernier and Kshlerin",
      "bank_account_number": "6415761219",
      "bank_account_name": "James Hudson",
      "is_verified": true,
      "created_at": "2026-03-26T21:44:31.318+00:00",
      "updated_at": "2026-03-26T21:44:31.318+00:00"
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

403 (Forbidden)

```json
{
  "error": "You are not authorized to view this profile.'"
}
```

---

### **11. List Products by A Verified Agro-dealer**

Fetch a list of products by a verified agro-dealer.

- **Endpoint:** `GET /products`
- **Auth Required:** Yes
- **Authorization:** Verified `agrodealer` role
- **Content-Type:** `application/json`

**Success Response (200 OK):**

```json
{
  "data": [
    {
      "id": "hgertxs38i5v0nf2g493el7n",
      "name": "Mancozeb 80WP",
      "category": "Fungicide",
      "unit": "1kg",
      "price": "3500.00",
      "stock_quantity": 48,
      "target_problems": "Early blight, Downy mildew.",
      "agro_dealer_profile_id": "rahv942immebxa0qcrnivd7z",
      "links": {
        { "view":
          { "method": "GET", "href": "/api/v1/products/hgertxs38i5v0nf2g493el7n" },
          "update":
          { "method": "PUT", "href": "/api/v1/products/hgertxs38i5v0nf2g493el7n" }
        }
      }
    },
    // ...
  ],
  "links": {
    { "create":
      { "method": "POST", "href": "/api/v1/products" }
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

403 (Forbidden)

```json
{
  "error": "You cannot perform this action until you complete verification.'"
}
```

### **12. Create a Product by A Verified Agro-dealer**

Create a product.

- **Endpoint:** `POST /products/`
- **Auth Required:** Yes
- **Authorization:** Verified `agrodealer` role
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "name": "Mancozeb 80WP",
  "active_ingredient": "Mancozeb 80WP",
  "price": 3500,
  "stock_quantity": 4,
  "description": "This product targets the following... and should be applied by...", // optional
  "category": "Fungicide",
  "unit": "1 kg",
  "target_problems": "Early blight, Downy mildew" // optional
}
```

**Success Response (201 Created):**

```json
{
  "message": "Product created successfully.",
  "data": {
    "id": "lbap3onpjxz49st1u857e6p1",
    "name": "Mancozeb 80WP",
    "category": "Fungicide",
    "unit": "1kg",
    "price": "3500.00",
    "stock_quantity": 48,
    "target_problems": "Maize leaf spot, blight, and rust.",
    "description": "A protective wettable powder for maize and other cereal crops...",
    "created_at": "2026-03-27T07:36:16.147+00:00",
    "updated_at": "2026-03-27T07:36:16.147+00:00",
    "links": {
      { "view":
        { "method": "GET", "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1" },
        "update":
        { "method": "PUT", "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1" }
      }
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

403 (Forbidden)

```json
{
  "error": "You cannot perform this action until you complete verification.'"
}
```

422 (Unprocessable Entity)

```json
{
  "errors": [
    "Product name is required.",
    "Active Ingredient is required.",
    "Price is required.",
    "Stock Quantity is required",
    "Stock Quantity must be a number.",
    "Category is required.",
    "Category is invalid.",
    "Unit is required."
  ]
}
```

### **13. Show Product by A Verified Agro-dealer**

Show a product by a verified agro-dealer.

- **Endpoint:** `GET /products/:id`
- **Auth Required:** Yes
- **Authorization:** Verified `agrodealer` role
- **Content-Type:** `application/json`

**Success Response (200 OK):**

```json
{
  "data": {
    "id": "hgertxs38i5v0nf2g493el7n",
    "name": "Mancozeb 80WP",
    "category": "Fungicide",
    "unit": "1kg",
    "price": "3500.00",
    "stock_quantity": 48,
    "target_problems": "Maize leaf spot, blight, and rust.",
    "description": "A protective wettable powder for maize and other cereal crops...",
    "created_at": "2026-03-27T07:36:16.147+00:00",
    "updated_at": "2026-03-27T07:36:16.147+00:00",
    "links": {
      { "view":
        { "method": "GET", "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1" },
        "update":
        { "method": "PUT", "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1" }
      }
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

403 (Forbidden)

```json
{
  "error": "You cannot perform this action until you complete verification.'"
}
```

404 (Not Found)

```json
{
  "error": "Product not found.'"
}
```

### **14. Update Product by A Verified Agro-dealer**

Update a product by a verified agro-dealer.

- **Endpoint:** `PUT /products/:id`
- **Auth Required:** Yes
- **Authorization:** Verified `agrodealer` role
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "name": "Mancozeb 80WP",
  "active_ingredient": "Mancozeb 80WP",
  "price": 4500,
  "stock_quantity": 2,
  "description": "This product targets the following... and should be applied by...", // optional
  "category": "Fungicide",
  "unit": "1 kg",
  "target_problems": "Early blight, Downy mildew" // optional
}
```

**Success Response (200 OK):**

```json
{
  "message": "Product updated successfully.",
  "data": {
    "id": "hgertxs38i5v0nf2g493el7n",
    "name": "Mancozeb 80WP",
    "category": "Fungicide",
    "unit": "1kg",
    "price": "3500.00",
    "stock_quantity": 48,
    "target_problems": "Maize leaf spot, blight, and rust.",
    "description": "A protective wettable powder for maize and other cereal crops...",
    "created_at": "2026-03-27T07:36:16.147+00:00",
    "updated_at": "2026-03-27T07:36:16.147+00:00",
    "links": {
      { "view":
        { "method": "GET", "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1" },
        "update":
        { "method": "PUT", "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1" }
      }
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

403 (Forbidden)

```json
{
  "error": "You cannot perform this action until you complete verification.'"
}
```

404 (Not Found)

```json
{
  "error": "Product not found.'"
}
```

422 (Unprocessable Entity)

```json
{
  "errors": [
    "Product name is required.",
    "Active Ingredient is required.",
    "Price is required.",
    "Stock Quantity is required",
    "Stock Quantity must be a number.",
    "Category is required.",
    "Category is invalid.",
    "Unit is required."
  ]
}
```

### **Frontend Implementation Note**

> All the required fields must always be provided by the client during update, even if they did not change.

---

### **15. Scan an image and get diagnosis and treatment results**

- **Endpoint:** `POST /crop_scans`
- **Auth Required:** Yes
- **Authorization:** `farmer` role
- **Content-Type:** `multipart/form-data`

```
{
  image: file
}
```

**Success Response (200 Ok):**

```json
{
  "data": {
    "diagnosis": {
      "crop": "Maize",
      "disease": "Eyespot",
      "instructions": "Apply a recommended fungicide containing active ingredients like Azoxystrobin to control the spread of the disease."
    },
    "treatments": [
      {
        "id": "lcap3onpjxz47st1u857e6p1",
        "name": "Azoxystrobin",
        "active_ingredient": "Azoxystrobin",
        "price": "75190.60",
        "stock_quantity": 24,
        "unit": "1kg",
        "description": "Systemic protection for maize leaves against aggressive fungal infections.",
        "target_problems": "Maize eyespot, rust, rice blast, and powdery mildew.",
        "category": "Fungicide",
        "business_name": "Bailey - Schmidt",
        "business_address": "3098 Newton Road",
        "lga": "Eti-Osa",
        "state": "Lagos",
        "bank_name": "Stokes Group",
        "bank_account_number": "5239701059",
        "bank_account_name": "Bailey - Schmidt",
        "phone_number": "28653272469",
        "rank": 3,
        "links": {
          "create_order": {
            "method": "POST",
            "href": "/api/v1/products/lcap3onpjxz47st1u857e6p1/orders"
          }
        }
      },
      {
        "id": "lbap3onpjxz49st1u857e6p1",
        "name": "Mancozeb 80WP",
        "active_ingredient": "Mancozeb 80WP",
        "price": "74574.84",
        "stock_quantity": 50,
        "unit": "1kg",
        "description": "A protective wettable powder for maize and other cereal crops...",
        "target_problems": "Maize leaf spot, blight, and rust",
        "category": "Fungicide",
        "business_name": "Bailey - Schmidt",
        "business_address": "3098 Newton Road",
        "lga": "Eti-Osa",
        "state": "Lagos",
        "bank_name": "Stokes Group",
        "bank_account_number": "5239701059",
        "bank_account_name": "Bailey - Schmidt",
        "phone_number": "28653272469",
        "rank": 0.8121841996908188,
        "links": {
          "create_order": {
            "method": "POST",
            "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1/orders"
          }
        }
      }
    ]
  }
}
```

If the crop in the image is diagnosed as healthy, a success response is still returned:

```json
{
  "data": {
    "diagnosis": {
      "crop": "Maize",
      "instructions": "Your crop looks healthy! Keep up the good work with regular weeding and watering."
    }
  }
}
```

### **Frontend Implementation Note**

> The treatment results are returned in descending order of relevance based on a weighted PostgreSQL similarity search. The rank field represents how closely the product matches the AI's diagnosed active ingredient and target crop.
> To provide a better user experience for the farmer, use the rank value to label the results:

```JavaScript
/**
 * Higher rank indicates a stronger match between the AI diagnosis
 * and the specific product's active ingredients/crop category.
 */
const getMatchLabel = (rank) => {
  if (rank > 2.5) return "Best Match (Exact Chemical)";
  if (rank > 0.5) return "Recommended for this Crop";
  return "General Treatment";
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

422 (Unprocessable Entity)

```json
{
  "errors": [
    "Image is required.",
    "Image extension is not supported. Only jpg, jpeg, png, webp, heic, heif are supported.",
    "Image size must not exceed 10mb."
  ]
}
```

502 (Bad Gateway)

```json
{
  "error": "Diagnosis service currently unavailable."
}
```

If the image is not of a crop:

400 (Bad request)

```json
{
  "error": "This doesn't look like a crop. Please upload a clear photo of the affected plant leaves."
}
```

---

### **16. Get crop scan history**

- **Endpoint:** `GET /crop_scans`
- **Auth Required:** Yes
- **Authorization:** `farmer` role
- **Content-Type:** `application/json`

**Success Response (200 Ok):**

```json
{
  "data": [
    {
      "id": "lcap3onpjxz47st1u857e6p1",
      "farmer_profile_id": "lbap3onpjxz49st1u857e6p1",
      "crop": "Maize",
      "disease": "Eyespot",
      "instructions": "Apply a recommended fungicide containing active ingredients like Azoxystrobin to control the spread of the disease.",
      "created_at": "2026-03-22T14:11:48.959+00:00",
      "links": {
        "get_treatments": {
          "method": "GET",
          "href": "/api/v1/crop_scans/hgertxs38i5v0nf2g493el7n/treatments"
        }
      }
    },
    {
      "id": "lcap3onpjxz47st1u857e6p1",
      "farmer_profile_id": "lbap3onpjxz49st1u857e6p1",
      "crop": "Maize",
      "disease": null, // Healthy crop
      "instructions": "Your crop looks healthy! Keep up the good work with regular weeding and watering.",
      "created_at": "2026-03-22T14:11:48.959+00:00",
      "links": {
        /*No `get_treatments` link*/
      }
    }
  ]
}
```

NB: For a healthy crop, the `disease` field is `null` and no `get_treatments` link is returned.

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

403 (Forbidden)

```json
{
  "error": "You do not have permission to access this resource."
}
```

### **17. Get treatment results for a crop scan**

- **Endpoint:** `GET /crop_scans/:crop_scan_id/treatments`
- **Auth Required:** Yes
- **Authorization:** `farmer` role
- **Content-Type:** `application/json`

**Success Response (200 Ok):**

```json
{
  "data": [
    {
      "id": "lcap3onpjxz47st1u857e6p1",
      "name": "Azoxystrobin",
      "active_ingredient": "Azoxystrobin",
      "price": "75190.60",
      "stock_quantity": 24,
      "unit": "1kg",
      "description": "Systemic protection for maize leaves against aggressive fungal infections.",
      "target_problems": "Maize eyespot, rust, rice blast, and powdery mildew.",
      "category": "Fungicide",
      "business_name": "Bailey - Schmidt",
      "business_address": "3098 Newton Road",
      "lga": "Eti-Osa",
      "state": "Lagos",
      "bank_name": "Stokes Group",
      "bank_account_number": "5239701059",
      "bank_account_name": "Bailey - Schmidt",
      "phone_number": "28653272469",
      "rank": 3,
      "links": {
        "create_order": {
          "method": "POST",
          "href": "/api/v1/products/lcap3onpjxz47st1u857e6p1/orders"
        }
      }
    },
    {
      "id": "lbap3onpjxz49st1u857e6p1",
      "name": "Mancozeb 80WP",
      "active_ingredient": "Mancozeb 80WP",
      "price": "74574.84",
      "stock_quantity": 50,
      "unit": "1kg",
      "description": "A protective wettable powder for maize and other cereal crops...",
      "target_problems": "Maize leaf spot, blight, and rust",
      "category": "Fungicide",
      "business_name": "Bailey - Schmidt",
      "business_address": "3098 Newton Road",
      "lga": "Eti-Osa",
      "state": "Lagos",
      "bank_name": "Stokes Group",
      "bank_account_number": "5239701059",
      "bank_account_name": "Bailey - Schmidt",
      "phone_number": "28653272469",
      "rank": 0.8121841996908188,
      "links": {
        "create_order": {
          "method": "POST",
          "href": "/api/v1/products/lbap3onpjxz49st1u857e6p1/orders"
        }
      }
    }
  ]
}
```

### **Frontend Implementation Note**

> The same structure for the `treatments` array returned in the crop scan & diagnose endpoint (`POST /crop_scans`) is returned in `data` for this endpoint. Client should also use the `rank` field for UI/UX labelling as mentioned earlier.

> If the crop scan was for a healthy crop, a success response is still returned with an empty data array. This should be unnecessary if the client complies with the server's HATEOAS standard, because the `get_treatments` link is not returned for healthy crop.

```json
{
  "data": []
}
```

### **18. Wallet topup initialization**

- **Endpoint:** `POST /wallets/topup/initialize`
- **Auth Required:** Yes
- **Authorization:** `farmer` or `agrodealer` role
- **Content-Type:** `application/json`

**Request Body:**

JSON

```json
{
  "amount": "4000", // Amount in Main Unit (Naira)
  "callback_url": "https://farmxnap.vercel.app/farmer/dashboard/wallet" // Frontend URL to redirect to from payment checkout screen
}
```

**Success Response (200 Ok):**

```json
{
  "message": "Wallet topup initialized successfully.",
  "data": {
    "access_code": "cgoog5o4s96yf33",
    "authorization_url": "https://checkout.paystack.com/cgoog5o4s96yf33",
    "reference": "FXP-49C52AAD-1785477071905"
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

422 (Unprocessable Entity)

```json
{
  "errors": [
    "Amount is required.",
    "Amount must be a number.",
    "Amount must be between 100 and 1,000,000.",
    "Callback URL is required."
  ]
}
```

400 (Bad Request)

```json
{
  "error": "Invalid callback URL domain."
}
```

404 (Not Found)

```json
{
  "error": "No profile found for the user."
}
```

404 (Not Found)

```json
{
  "error": "No wallet found for the user."
}
```

### **19. Wallet topup verification**

- **Endpoint:** `GET /wallets/topup/verify`
- **Auth Required:** Yes
- **Authorization:** `farmer` or `agrodealer` role
- **Content-Type:** `application/json`

**Querystring:**

JSON

```json
{
  "reference": "FXP-49C52AAD-1785477071905"
}
```

e.g `GET /wallets/topup/verify?reference=FXP-49C52AAD-1785477071905`

**Success Response (200 Ok):**

```json
{
  "message": "Wallet topup processed with status: pending.",
  "data": {
    "status": "pending", // pending | completed | failed
    "amount": 4000
  }
}
```

If the verification has already been processed by a webhook with a success event, this response is returned:

200 (Ok)

```json
{
  "message": "Wallet topup already completed.",
  "data": {
    "status": "completed",
    "amount": 4000
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

422 (Unprocessable Entity)

```json
{
  "errors": ["Reference is required."]
}
```

404 (Not Found)

```json
{
  "error": "No profile found for the user."
}
```

404 (Not Found)

```json
{
  "error": "No wallet found for the user."
}
```

404 (Not Found)

```json
{
  "error": "Transaction not found for the reference."
}
```

400 (Bad Request)

```json
{
  "error": "Transaction verification failed due to amount mismatch."
}
```

### **20. View wallet balance**

- **Endpoint:** `GET /wallets/me`
- **Auth Required:** Yes
- **Authorization:** `farmer` or `agrodealer` role
- **Content-Type:** `application/json`

**Success Response (200 Ok):**

```json
{
  "message": "Wallet balance retrieved successfully.",
  "data": {
    "id": "pgifmuyrum12d9yxk7uxbaji",
    "currency": "NGN",
    "balance": 4000.0,
    "locked_balance": 1000.0,
    "available_balance": 3000.0,
    "links": {
      "initialize_topup": { "method": "POST", "href": "/api/v1/wallets/topup/initialize" }
    }
  }
}
```

**Error Responses**

401 (Unauthorized)

```json
{
  "error": "Unauthorized access"
}
```

404 (Not Found)

```json
{
  "error": "No profile found for the user."
}
```

404 (Not Found)

```json
{
  "error": "No wallet found for the user."
}
```

### **Frontend Implementation Note**

1. Initialization & Redirection: Call `POST /wallets/topup/initialize` with the top-up amount (in Naira). Redirect the user's browser/WebView directly to the `authorization_url` returned in the response payload.

2. Return & Verification Handling:

- When payment completes, Paystack redirects the browser back to the app (from the `callback_url` you provided during initialization) with query parameters e.g.: If the `callback_url` was `https://farmxnap.vercel.app/farmer/dashboard/wallet`, then Paystack redirects to `https://farmxnap.vercel.app/farmer/dashboard/wallet?trxref=FXP-49C52AAD-1785477071905&reference=FXP-49C52AAD-1785477071905`

- Extract Reference: On page load, check the URL query parameters for `reference` (or fallback to trxref).

- Call Verification: Call `GET /wallets/topup/verify?reference=<REFERENCE>`.

3. UI State (What to render based on `/verify` response):

- If data.status === `completed`, show a Success Modal / Toast: "Top-up of ₦4,000 successful!". Immediately call `GET /wallets/me` to refresh the wallet balance displayed in the app header/dashboard. Clear the reference parameter from the browser URL.

- If data.status === `pending`: Show a Processing Banner / Spinner: "We are confirming your payment with Paystack...". Poll the verification endpoint (`GET /wallets/topup/verify?reference=...`) up to 3 times, waiting 3 seconds between each request. If it transitions to completed during polling, trigger the Success state above. If it stays pending after 3 attempts, stop polling and show an informational card: "Your payment is currently being processed. Your balance will update automatically once confirmed."

- If API returns 400 (Amount Mismatch) or 404 (Transaction Not Found), show an Error Alert: "Payment verification failed. Please contact support if you were charged.". Clear the reference parameter from the URL.

> NOTE: All response amounts are returned in Main Unit (Naira).

---

## **Admin Endpoints**

### **Frontend Implementation Note**

> For this demo, there is no dedicated signup flow for admin. Therefore, the endpoints for the admin dashboard are protected by a static secret key. Every request must include the following header:

```json
{
  "X-Admin-Secret": "one-milli"
}
```

[!CAUTION]
Forbidden (403): If this header is missing or incorrect, the server will return a 403 Forbidden response.

```json
{
  "error": "You are not authorized to view this."
}
```

### **1. List All Users & Profiles**

Fetch a master list of all registered users (Farmers and Agro-Dealers) with their profile details.

- **Endpoint:** `GET /users`
- **Auth Required:** Admin Auth
- **Content-Type:** `application/json`

**Success Response (200 OK):**

```json
{
  "data": [
    {
      "id": "hbj6l649zdfw0jc425yu5d9y",
      "phone_number": "08012345678",
      "role": "farmer",
      "farmerProfile": {
        "id": "cbj4l649zdfw0jd425yu5d7z",
        "user_id": "hbj6l649zdfw0jc425yu5d9y",
        "full_name": "Deborah Okeke",
        "state": "Lagos",
        "lga": "My LGA",
        "primary_crop": "Plantain",
        "created_at": "2026-03-22T14:11:48.959+00:00",
        "updated_at": "2026-03-22T14:11:48.959+00:00"
      },
      "agroDealerProfile": null,
      "links": {}
    }
    {
      "id": "lbspcekxgldpfmmifpm8nwic",
      "phone_number": "08012345678",
      "role": "agrodealer",
      "farmerProfile": null,
      "agroDealerProfile": {
        "id": "lbap3onpjxz49st1u857e6p1",
        "user_id": "lbspcekxgldpfmmifpm8nwic",
        "business_name": "Torp Inc",
        "cac_registration_number": "crinis",
        "state": "Georgia",
        "lga": "My LGA",
        "is_verified": false,
        "created_at": "2026-03-22T14:12:32.978+00:00",
        "updated_at": "2026-03-22T14:12:32.978+00:00"
      },
      "links": {
        "verify_agro_dealer": {
          "method": "PATCH",
          "href": "/api/v1/users/lbspcekxgldpfmmifpm8nwic/agro_dealer_profiles/lbap3onpjxz49st1u857e6p1/verify"
        }
      }
    }
  ]
}
```

### **Frontend Implementation Note**

> The client should use the role to correctly populate the profile list screen on the admin dashboard.

### **2. Verify Agro-Dealer**

Mark an agro-dealer as verified.
(Ideally, this is done after admin have reviewed the business documents)

- **Endpoint:** `PATCH /users/:user_id/agro_dealer_profiles/:id/verify`
- **Auth Required:** Admin Auth
- **Content-Type:** `application/json`

**Success Response (200 OK):**

```json
{
  "message": "AgroDealer verified successfully.",
  "data": {
    "id": "lbap3onpjxz49st1u857e6p1",
    "business_name": "Lekki Farm Spray",
    "is_verified": true
  }
}
```

**Note:**
This endpoint is idempotent. If the dealer is already verified, it will return success without error.

**Error Responses**

404 (Not Found)

```json
{
  "error": "AgroDealer not found."
}
```

# todo: Update docs with order creation, payment callback and redirect
