## Shop owner verification (KYC)

Per-store onboarding for the **shop owner / desktop admin** wizard under **`/stores/:storeId`**. One verification row per store (`ShopOwnerVerification`); OTP challenges use **`ShopOwnerOtpChallenge`**.

**Prerequisites**

- Run **Prisma migrations** so the verification tables exist.
- **Supabase Storage:** bucket **`shop-owner-verification`** (recommended **public**; object paths `{storeId}/verification/{uuid}.{ext}`). Same **`SUPABASE_URL`** + **`SUPABASE_SERVICE_ROLE_KEY`** as other Storage routes.
- **OTP:** no SMS provider in this version. OTP expires in **10 minutes**. If **`NODE_ENV !== "production"`**, the six-digit code is **logged on the server**. Optional **`DEV_RETURN_SHOP_OWNER_OTP=true`** adds **`devOtp`** to the `send-otp` response (never in production). Optional hash pepper: **`SHOP_OWNER_OTP_PEPPER`**.

**Statuses:** `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`. This API only sets **`SUBMITTED`** from the client via **`POST …/submit`**. After **`REJECTED`**, **`PATCH`** is allowed and resets the row to **`DRAFT`**.

A desktop-oriented walkthrough lives in **`admin_api.md` → Shop owner verification**; the HTTP contract below is canonical.

---

### `GET /stores/:storeId/owner-verification`

`:storeId` is a UUID.

**Response `200`**

```json
{ "verification": null }
```

or

```json
{
  "verification": {
    "id": "uuid",
    "storeId": "uuid",
    "status": "DRAFT",
    "submittedAt": null,
    "reviewedAt": null,
    "rejectionReason": null,
    "ownerFullName": "string | null",
    "mobile": "string | null",
    "mobileOtpVerified": false,
    "mobileOtpVerifiedAt": null,
    "email": "string | null",
    "shopName": "string | null",
    "shopAddressFull": "string | null",
    "shopPinCode": "string | null",
    "shopCategory": "string | null",
    "openingHours": {},
    "gstCertificateUrl": "string | null",
    "tradeLicenseUrl": "string | null",
    "panCardUrl": "string | null",
    "udyamRegistrationUrl": "string | null",
    "latitude": "string | null",
    "longitude": "string | null",
    "googleMapsPlaceId": "string | null",
    "googleMapsUrl": "string | null",
    "addressConfirmed": false,
    "shopFrontPhotoUrl": "string | null",
    "shopInsidePhotoUrl": "string | null",
    "ownerSelfieInShopUrl": "string | null",
    "bankAccountNumber": "string | null",
    "bankIfsc": "string | null",
    "upiId": "string | null",
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601"
  }
}
```

`latitude` / `longitude` are serialized as **strings** (decimal), same style as money fields elsewhere.

**Errors:** `404` if the store does not exist.

---

### `PATCH /stores/:storeId/owner-verification`

**Request body** — JSON, **`Content-Type: application/json`**. **At least one** field; **unknown keys are rejected** (strict schema).

| Field                  | Type                     | Rules / notes                                                                                             |
| ---------------------- | ------------------------ | --------------------------------------------------------------------------------------------------------- |
| `ownerFullName`        | string                   | 1–200 chars                                                                                               |
| `mobile`               | string                   | Normalized to digits server-side; **clears** `mobileOtpVerifiedAt` until OTP is verified again            |
| `email`                | string                   | Valid email, max 320 chars                                                                                |
| `shopName`             | string                   | 1–512 chars                                                                                               |
| `shopAddressFull`      | string                   | 1–5000 chars                                                                                              |
| `shopPinCode`          | string                   | Exactly **6** digits                                                                                      |
| `shopCategory`         | enum                     | `GROCERY`, `CLOTHING`, `ELECTRONICS`, `RESTAURANT`, `PHARMACY`, `HARDWARE`, `BEAUTY`, `SERVICES`, `OTHER` |
| `openingHours`         | string, array, or object | Stored as JSON; non-empty required before submit                                                          |
| `gstCertificateUrl`    | URL, `""`, or `null`     | With trade / PAN / Udyam URLs                                                                             |
| `tradeLicenseUrl`      | URL, `""`, or `null`     |                                                                                                           |
| `panCardUrl`           | URL, `""`, or `null`     |                                                                                                           |
| `udyamRegistrationUrl` | URL, `""`, or `null`     |                                                                                                           |
| `latitude`             | number or `null`         | WGS84                                                                                                     |
| `longitude`            | number or `null`         | WGS84                                                                                                     |
| `googleMapsPlaceId`    | string or `null`         | Non-empty **or** set `googleMapsUrl` before submit                                                        |
| `googleMapsUrl`        | URL or `null`            | Alternative to place id                                                                                   |
| `addressConfirmed`     | boolean                  | Must be **true** before submit                                                                            |
| `shopFrontPhotoUrl`    | URL, `""`, or `null`     | Required URL before submit                                                                                |
| `shopInsidePhotoUrl`   | URL, `""`, or `null`     | Required URL before submit                                                                                |
| `ownerSelfieInShopUrl` | URL, `""`, or `null`     | **Optional**                                                                                              |
| `bankAccountNumber`    | string                   | 5–32 chars                                                                                                |
| `bankIfsc`             | string                   | `AAAA0XXXXXX` (normalized to uppercase)                                                                   |
| `upiId`                | string                   | `localpart@host` style, 3–256 chars                                                                       |

**Response `200`**

```json
{
  "verification": {
    /* same shape as GET */
  }
}
```

**Errors:** `404` store; `409` if `status` is `SUBMITTED`, `UNDER_REVIEW`, or `APPROVED` (row not editable). `400` validation (Zod).

---

### `POST /stores/:storeId/owner-verification/send-otp`

**Request body**

| Field    | Type   | Rules                                                  |
| -------- | ------ | ------------------------------------------------------ |
| `mobile` | string | Min length 10 as sent; digits used after normalization |

**Response `200`**

```json
{
  "ok": true,
  "expiresAt": "ISO8601"
}
```

If **`DEV_RETURN_SHOP_OWNER_OTP=true`**, a **`devOtp`** string is also returned (development only).

---

### `POST /stores/:storeId/owner-verification/verify-otp`

**Request body**

| Field    | Type   | Rules                          |
| -------- | ------ | ------------------------------ |
| `mobile` | string | Same normalization as send-otp |
| `otp`    | string | Exactly **6** digits           |

**Response `200`**

```json
{
  "verification": {
    /* shape as GET; mobileOtpVerified true */
  }
}
```

**Errors:** `400` invalid or expired OTP.

---

### `POST /stores/:storeId/owner-verification/submit`

No body.

Validates that the row exists, `status` is **`DRAFT`**, and all of the following are satisfied (otherwise **`400`** with `code` **`VALIDATION_ERROR`** and a message listing missing keys):

| Requirement                                                                                      |
| ------------------------------------------------------------------------------------------------ |
| `ownerFullName`, `mobile`, `email` set                                                           |
| Mobile OTP verified (`mobileOtpVerifiedAt` set via verify-otp)                                   |
| `shopName`, `shopAddressFull`, `shopPinCode` (6 digits), `shopCategory`                          |
| `openingHours` non-empty (JSON / string)                                                         |
| **At least one** of `gstCertificateUrl`, `tradeLicenseUrl`, `panCardUrl`, `udyamRegistrationUrl` |
| `latitude` and `longitude` set                                                                   |
| `addressConfirmed` **true**                                                                      |
| **Either** non-empty `googleMapsPlaceId` **or** `googleMapsUrl`                                  |
| `shopFrontPhotoUrl`, `shopInsidePhotoUrl`                                                        |
| `bankAccountNumber`, `bankIfsc`, `upiId`                                                         |

`ownerSelfieInShopUrl` is **not** required.

**Response `200`**

```json
{
  "verification": {
    /* status SUBMITTED, submittedAt set */
  }
}
```

**Errors:** `400` nothing saved yet, or validation; `409` if not **`DRAFT`**.

---

### `POST /stores/:storeId/owner-verification/uploads`

**Request:** **`multipart/form-data`**. Fields:

| Field  | Type   | Rules                                                                                                                     |
| ------ | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| `file` | file   | Required. **JPEG, PNG, WebP, GIF**, or **PDF**. Max **10 MB**.                                                            |
| `kind` | string | One of: `GST_CERTIFICATE`, `TRADE_LICENSE`, `PAN_CARD`, `UDYAM_REGISTRATION`, `SHOP_FRONT`, `SHOP_INSIDE`, `OWNER_SELFIE` |

**Response `201`**

```json
{
  "upload": {
    "kind": "GST_CERTIFICATE",
    "bucket": "shop-owner-verification",
    "path": "store-uuid/verification/uuid.jpg",
    "publicUrl": "https://…"
  }
}
```

The client should then **`PATCH`** the matching URL field (`gstCertificateUrl`, `shopFrontPhotoUrl`, etc.) with **`publicUrl`**.

**Errors:** `400` missing `file` / `kind` or bad type; `409` uploads only when status is **`DRAFT`** or **`REJECTED`**; `404` store; `502` / `503` storage.

---
