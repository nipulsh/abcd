# ScanPay Admin Panel (Shop Owner) — HTTP API

This document describes the **HTTP endpoints the shop-owner admin UI** should call. They are served by the same ScanPay backend as the public API; paths and JSON shapes match **`api.md`**, which remains the canonical full contract.

**There is no `/admin` prefix today.** Admin features use the existing resources (`/stores`, `/stores/:storeId/products`, `/products/...`, `/stores/:storeId/catalog-product-images`, `/transactions/...`). Reserve an `Authorization` header for future authenticated admin access.

For global conventions (headers, error JSON, CORS, money as strings), see **`api.md` → Conventions**.

---

## Quick reference

| Area | Method | Path | Admin use |
| ---- | ------ | ---- | --------- |
| Health | `GET` | `/health` | Liveness / status checks |
| Stores | `GET` | `/stores` | Store picker, dashboards |
| Stores | `POST` | `/stores` | Onboarding — create a store |
| Stores | `GET` | `/stores/:storeId` | Store settings / context |
| Stores | `PATCH` | `/stores/:storeId` | Rename / update store |
| Stores | `DELETE` | `/stores/:storeId` | Remove store (when allowed) |
| Catalog images | `GET` | `/stores/:storeId/catalog-product-images` | Gallery of uploaded images |
| Catalog images | `POST` | `/stores/:storeId/catalog-product-images` | Upload product photo (`multipart/form-data`) |
| Products | `GET` | `/stores/:storeId/products` | Paginated catalog (`page`, `limit`, `status`) |
| Products | `POST` | `/stores/:storeId/products` | Create product |
| Products | `GET` | `/stores/:storeId/products/by-barcode/:barcode` | Lookup by barcode (encode path segment) |
| Products | `GET` | `/products/:productId` | Load one product by id |
| Products | `PATCH` | `/products/:productId` | Edit product (incl. `status`) |
| Products | `DELETE` | `/products/:productId` | Delete product |
| Transactions | `GET` | `/transactions/:transactionId` | Order / payment detail by id |
| Transactions | `GET` | `/transactions/by-qr-token/:qrToken` | Lookup by checkout QR token |
| Transactions | `PATCH` | `/transactions/:transactionId/status` | Mark pending / completed / void, set payment method |
| Transactions | `POST` | `/transactions/:transactionId/payment-webhook` | Simulate external PSP callback (`PENDING` only) |

**Not covered here as primary admin CRUD:** `/carts` routes are for the **shopper checkout** flow (`api.md` → Carts). An admin app may deep-link or embed that flow but does not need cart APIs for catalog or store settings.

---

## Health

### `GET /health`

**Response `200`**

```json
{ "ok": true }
```

---

## Stores

`:storeId` path parameters must be UUIDs unless noted otherwise.

### `GET /stores`

Lists all stores, newest first. Use for a store switcher when the operator has access to multiple stores.

**Response `200`**

```json
{
  "stores": [
    {
      "id": "uuid",
      "name": "string",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601"
    }
  ]
}
```

---

### `POST /stores`

**Request body** — `Content-Type: application/json`

| Field  | Type   | Rules |
| ------ | ------ | ----- |
| `name` | string | Required, 1–512 characters |

**Response `201`**

```json
{
  "store": {
    "id": "uuid",
    "name": "string",
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601"
  }
}
```

---

### `GET /stores/:storeId`

**Response `200`**

```json
{
  "store": {
    "id": "uuid",
    "name": "string",
    "createdAt": "ISO8601",
    "updatedAt": "ISO8601"
  }
}
```

**Errors:** `404` if the store does not exist.

---

### `PATCH /stores/:storeId`

**Request body** — at least one field:

| Field  | Type   | Rules |
| ------ | ------ | ----- |
| `name` | string | Optional, 1–512 characters |

**Response `200`** — same `store` object as `GET /stores/:storeId`.

**Errors:** `404` if the store is not found.

---

### `DELETE /stores/:storeId`

**Response `204`** — empty body.

**Errors:** `404` if the store is not found; `409` if related data blocks deletion.

---

## Store catalog images (Supabase Storage)

Product photos for the admin catalog UI live in **Supabase Storage** (bucket **`catalog-product-images`**, object keys `{storeId}/{uuid}.{ext}`). The server needs **`SUPABASE_URL`** and **`SUPABASE_SERVICE_ROLE_KEY`**.

Upload requests use **`Content-Type: multipart/form-data`** (not JSON). See **`api.md` → Store catalog images** for bucket setup, response shapes, and error codes (`502` / `503` when storage fails or is unconfigured).

### `GET /stores/:storeId/catalog-product-images`

Lists objects under the store prefix; each item includes **`publicUrl`** when the bucket is public (recommended for mobile display).

### `POST /stores/:storeId/catalog-product-images`

**Multipart fields**

| Field       | Type | Rules |
| ----------- | ---- | ----- |
| `file`      | file | Required; JPEG, PNG, WebP, or GIF; max **5 MB** |
| `productId` | UUID string | Optional; if set, updates that product’s `imageUrl` (product must belong to this store) |

**Response `201`** — `{ "image": { "bucket", "path", "publicUrl" } }` and optionally `{ "product": { ... } }` when `productId` is sent.

---

## Products (catalog)

Decimal fields such as **`price`** are returned as **strings** in JSON.

### `GET /stores/:storeId/products`

Paginated catalog for one store.

**Query parameters**

| Name     | Type    | Default  | Rules |
| -------- | ------- | -------- | ----- |
| `page`   | integer | `1`      | ≥ 1 |
| `limit`  | integer | `20`     | 1–100 |
| `status` | enum    | `ACTIVE` | `ACTIVE`, `ARCHIVED`, or `DISCONTINUED` |

**Response `200`**

```json
{
  "items": [
    {
      "id": "uuid",
      "storeId": "uuid",
      "barcode": "string",
      "name": "string",
      "price": "string",
      "description": "string | null",
      "imageUrl": "string | null",
      "stockQty": 0,
      "status": "ACTIVE | ARCHIVED | DISCONTINUED",
      "createdAt": "ISO8601",
      "updatedAt": "ISO8601"
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 0,
  "totalPages": 0
}
```

**Errors:** `404` if the store does not exist.

---

### `POST /stores/:storeId/products`

**Request body**

| Field         | Type    | Rules |
| ------------- | ------- | ----- |
| `barcode`     | string  | Required; max 128 chars; unique per store |
| `name`        | string  | Required; max 512 chars |
| `price`       | number  | Required; &gt; 0; finite |
| `description` | string  | Optional; max 5000 chars |
| `imageUrl`    | string  | Optional; valid URL or `""` to clear |
| `stockQty`    | integer | Optional; default `0`; ≥ 0 |

**Response `201`** — `{ "product": { ... } }` (same fields as list items).

**Errors:** `404` store; `409` duplicate barcode.

---

### `GET /stores/:storeId/products/by-barcode/:barcode`

Use **`encodeURIComponent(barcode)`** on the path segment when the barcode contains reserved characters.

**Response `200`** — `{ "product": { ... } }`.

**Errors:** `400` empty barcode; `404` store or no matching product for that store (including non-active rows per server rules).

---

### `GET /products/:productId`

`:productId` is a UUID.

**Response `200`** — `{ "product": { ... } }`.

**Errors:** `404` if the product does not exist.

---

### `PATCH /products/:productId`

**Request body** — at least one field:

| Field         | Type |
| ------------- | ---- |
| `barcode`     | string (max 128) |
| `name`        | string (max 512) |
| `price`       | number (&gt; 0) |
| `description` | string or `null` (max 5000) |
| `imageUrl`    | URL string, `""`, or `null` |
| `stockQty`    | integer ≥ 0 |
| `status`      | `ACTIVE` \| `ARCHIVED` \| `DISCONTINUED` |

**Response `200`** — `{ "product": { ... } }`.

**Errors:** `404` product; `409` barcode conflict.

---

### `DELETE /products/:productId`

**Response `204`** — empty body.

**Errors:** `404` product; `409` if still referenced by cart lines.

---

## Transactions (payments & counter)

Transaction JSON returned by the API today includes **`id`**, **`cartId`**, **`qrToken`**, **`status`**, **`totalAmount`** (string), **`paymentMethod`**, **`externalTxId`**, **`paidAt`**, **`createdAt`**, **`updatedAt`**. It does **not** embed line items; use **`cartId`** with a future or internal cart API if you need basket detail.

Statuses: **`PENDING`**, **`COMPLETED`**, **`VOID`**.  
Payment methods (when set): **`CASH`**, **`CARD`**, **`MOBILE`**, **`QR_CODE`**, or `null`.

### `GET /transactions/by-qr-token/:qrToken`

Counter / verification lookup. Encode the token if needed (`encodeURIComponent`).

**Response `200`** — `{ "transaction": { ... } }`.

**Errors:** `400` empty token; `404` transaction.

---

### `GET /transactions/:transactionId`

**Response `200`** — `{ "transaction": { ... } }`.

**Errors:** `404`.

---

### `PATCH /transactions/:transactionId/status`

Updates status and optional payment metadata. Not allowed when the transaction is already **`COMPLETED`** or **`VOID`** (server returns **`409`**).

**Request body**

| Field           | Type   | Rules |
| --------------- | ------ | ----- |
| `status`        | enum   | `PENDING`, `COMPLETED`, or `VOID` |
| `paymentMethod` | enum   | Optional: `CASH`, `CARD`, `MOBILE`, `QR_CODE` |
| `externalTxId`  | string | Optional; must be unique if set |

The server sets **`paidAt`** when status becomes **`COMPLETED`**.

**Response `200`** — `{ "transaction": { ... } }`.

**Errors:** `404`; `409` terminal state or duplicate `externalTxId`.

---

### `POST /transactions/:transactionId/payment-webhook`

Simulates or handles an external payment provider callback. Transaction must be **`PENDING`**.

**Request body**

| Field           | Type   | Rules |
| --------------- | ------ | ----- |
| `externalTxId`  | string | Required; min length 1 |
| `status`        | enum   | `COMPLETED` or `VOID` |
| `paymentMethod` | enum   | Optional |

**Response `200`** — `{ "transaction": { ... } }`.

**Errors:** `404`; `409` if not pending or unique constraint on `externalTxId`.

---

## Gaps & notes for admin product design

| Need | Current API |
| ---- | ----------- |
| List all transactions for a store / date range | **Not implemented** — only fetch by `transactionId` or `qrToken`. |
| User / staff accounts for a store | **No REST user resource** — see **`api.md` → Users**. |
| Dedicated admin authentication | **Not implemented** — same open routes as `api.md`; plan `Authorization` for production. |
| Store logo / banner uploads | Bucket **`store-brand-assets`** is reserved; **no API yet**. |

When new admin-only routes are added, extend this file and **`api.md`** together so mobile and admin clients stay aligned.
