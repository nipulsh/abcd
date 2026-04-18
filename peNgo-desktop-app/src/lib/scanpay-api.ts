/**
 * ScanPay admin HTTP client — see admin_api.md (paths, shapes, errors).
 */

import { supabase, SUPABASE_CONFIGURED } from "@/lib/supabase";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function getScanPayApiBase(): string {
  const raw = import.meta.env.VITE_SCANPAY_API_BASE?.trim();
  return (raw ? raw.replace(/\/$/, "") : "http://localhost:3000") || "http://localhost:3000";
}

/** ngrok free tier may serve an interstitial without CORS on preflight unless this header is sent. */
function ngrokBypassHeaders(): HeadersInit {
  return /ngrok/i.test(getScanPayApiBase()) ? { "ngrok-skip-browser-warning": "true" } : {};
}

function mergeRequestHeaders(base: HeadersInit | undefined): Headers {
  const h = new Headers(base);
  for (const [k, v] of Object.entries(ngrokBypassHeaders())) {
    h.set(k, String(v));
  }
  return h;
}

async function authHeaders(): Promise<HeadersInit> {
  if (!SUPABASE_CONFIGURED) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function errMessage(status: number, body: unknown, pathForHint?: string): string {
  if (body && typeof body === "object" && "message" in body) {
    const m = (body as { message?: unknown }).message;
    if (typeof m === "string" && m) return m;
  }
  if (body && typeof body === "object" && "error" in body) {
    const e = (body as { error?: unknown }).error;
    if (typeof e === "string" && e) return e;
    if (typeof e === "object" && e !== null && "message" in e) {
      const m = (e as { message?: unknown }).message;
      if (typeof m === "string" && m) return m;
    }
  }
  if (status === 404) {
    const p = pathForHint ?? "";
    return `HTTP 404 for ${p || "API"} — With ngrok, tunnel the Node API (e.g. port 3000), not the Vite/Tauri UI (1420). Open ${getScanPayApiBase()}/health in a browser; it should return {"ok":true}.`;
  }
  return `HTTP ${status}`;
}

export async function scanpayRequest<T>(
  path: string,
  init?: RequestInit & { json?: unknown },
): Promise<T> {
  const url = `${getScanPayApiBase()}${path}`;
  const headers = mergeRequestHeaders(init?.headers);
  const auth = await authHeaders();
  Object.entries(auth).forEach(([k, v]) => headers.set(k, String(v)));

  let body: BodyInit | undefined = init?.body === null ? undefined : init?.body;
  if (init?.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(init.json);
  }

  const res = await fetch(url, { ...init, headers, body });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = { raw: text };
    }
  }

  if (!res.ok) {
    throw new ApiError(errMessage(res.status, parsed, path), res.status, parsed);
  }

  return parsed as T;
}

// --- Types (admin_api.md) ---

export type StoreRecord = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type ProductStatus = "ACTIVE" | "ARCHIVED" | "DISCONTINUED";

export type CatalogProduct = {
  id: string;
  storeId: string;
  barcode: string;
  name: string;
  price: string;
  description: string | null;
  imageUrl: string | null;
  stockQty: number;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
};

export type TransactionStatus = "PENDING" | "COMPLETED" | "VOID";
export type TransactionPaymentMethod = "CASH" | "CARD" | "MOBILE" | "QR_CODE";

export type TransactionRecord = {
  id: string;
  cartId: string;
  qrToken: string;
  status: TransactionStatus;
  totalAmount: string;
  paymentMethod: TransactionPaymentMethod | null;
  externalTxId: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CatalogImage = {
  bucket: string;
  path: string;
  publicUrl: string | null;
};

// --- Health ---

export async function getHealth(): Promise<{ ok: boolean }> {
  return scanpayRequest<{ ok: boolean }>("/health");
}

// --- Stores ---

export async function listStores(): Promise<{ stores: StoreRecord[] }> {
  return scanpayRequest<{ stores: StoreRecord[] }>("/stores");
}

export async function createStore(name: string): Promise<{ store: StoreRecord }> {
  return scanpayRequest<{ store: StoreRecord }>("/stores", { method: "POST", json: { name } });
}

export async function getStore(storeId: string): Promise<{ store: StoreRecord }> {
  return scanpayRequest<{ store: StoreRecord }>(`/stores/${storeId}`);
}

export async function patchStore(storeId: string, body: { name?: string }): Promise<{ store: StoreRecord }> {
  return scanpayRequest<{ store: StoreRecord }>(`/stores/${storeId}`, { method: "PATCH", json: body });
}

export async function deleteStore(storeId: string): Promise<void> {
  await scanpayRequest<void>(`/stores/${storeId}`, { method: "DELETE" });
}

// --- Catalog images ---

export async function uploadCatalogImage(
  storeId: string,
  file: File,
  productId?: string,
): Promise<{ image: CatalogImage; product?: CatalogProduct }> {
  const fd = new FormData();
  fd.set("file", file);
  if (productId) fd.set("productId", productId);
  const url = `${getScanPayApiBase()}/stores/${storeId}/catalog-product-images`;
  const headers = mergeRequestHeaders(await authHeaders());
  const res = await fetch(url, { method: "POST", headers, body: fd });
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = { raw: text };
    }
  }
  if (!res.ok) {
    throw new ApiError(errMessage(res.status, parsed, new URL(url).pathname), res.status, parsed);
  }
  return parsed as { image: CatalogImage; product?: CatalogProduct };
}

// --- Products ---

export type ProductListParams = {
  page?: number;
  limit?: number;
  status?: ProductStatus;
};

export async function listStoreProducts(
  storeId: string,
  params?: ProductListParams,
): Promise<{
  items: CatalogProduct[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}> {
  const q = new URLSearchParams();
  if (params?.page != null) q.set("page", String(params.page));
  if (params?.limit != null) q.set("limit", String(params.limit));
  if (params?.status) q.set("status", params.status);
  const qs = q.toString();
  return scanpayRequest(`/stores/${storeId}/products${qs ? `?${qs}` : ""}`);
}

export async function getProductByBarcode(
  storeId: string,
  barcode: string,
): Promise<{ product: CatalogProduct }> {
  const enc = encodeURIComponent(barcode);
  return scanpayRequest(`/stores/${storeId}/products/by-barcode/${enc}`);
}

export async function createProduct(
  storeId: string,
  body: {
    barcode: string;
    name: string;
    price: number;
    description?: string;
    imageUrl?: string;
    stockQty?: number;
  },
): Promise<{ product: CatalogProduct }> {
  return scanpayRequest(`/stores/${storeId}/products`, { method: "POST", json: body });
}

export async function getProduct(productId: string): Promise<{ product: CatalogProduct }> {
  return scanpayRequest(`/products/${productId}`);
}

export async function patchProduct(
  productId: string,
  body: Partial<{
    barcode: string;
    name: string;
    price: number;
    description: string | null;
    imageUrl: string | null | "";
    stockQty: number;
    status: ProductStatus;
  }>,
): Promise<{ product: CatalogProduct }> {
  return scanpayRequest(`/products/${productId}`, { method: "PATCH", json: body });
}

export async function deleteProduct(productId: string): Promise<void> {
  await scanpayRequest<void>(`/products/${productId}`, { method: "DELETE" });
}

// --- Transactions ---

export async function getTransaction(transactionId: string): Promise<{ transaction: TransactionRecord }> {
  return scanpayRequest(`/transactions/${transactionId}`);
}

export async function getTransactionByQrToken(qrToken: string): Promise<{ transaction: TransactionRecord }> {
  const enc = encodeURIComponent(qrToken);
  return scanpayRequest(`/transactions/by-qr-token/${enc}`);
}

export async function patchTransactionStatus(
  transactionId: string,
  body: {
    status: TransactionStatus;
    paymentMethod?: TransactionPaymentMethod;
    externalTxId?: string;
  },
): Promise<{ transaction: TransactionRecord }> {
  return scanpayRequest(`/transactions/${transactionId}/status`, { method: "PATCH", json: body });
}

export async function postTransactionPaymentWebhook(
  transactionId: string,
  body: {
    externalTxId: string;
    status: "COMPLETED" | "VOID";
    paymentMethod?: TransactionPaymentMethod;
  },
): Promise<{ transaction: TransactionRecord }> {
  return scanpayRequest(`/transactions/${transactionId}/payment-webhook`, { method: "POST", json: body });
}

// --- Shop owner verification (KYC) ---
// See verification_apis.md.

export type VerificationStatus = "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";

export type ShopCategory =
  | "GROCERY"
  | "CLOTHING"
  | "ELECTRONICS"
  | "RESTAURANT"
  | "PHARMACY"
  | "HARDWARE"
  | "BEAUTY"
  | "SERVICES"
  | "OTHER";

export type VerificationUploadKind =
  | "GST_CERTIFICATE"
  | "TRADE_LICENSE"
  | "PAN_CARD"
  | "UDYAM_REGISTRATION"
  | "SHOP_FRONT"
  | "SHOP_INSIDE"
  | "OWNER_SELFIE";

export type ShopOwnerVerification = {
  id: string;
  storeId: string;
  status: VerificationStatus;
  submittedAt: string | null;
  reviewedAt: string | null;
  rejectionReason: string | null;
  ownerFullName: string | null;
  mobile: string | null;
  mobileOtpVerified: boolean;
  mobileOtpVerifiedAt: string | null;
  email: string | null;
  shopName: string | null;
  shopAddressFull: string | null;
  shopPinCode: string | null;
  shopCategory: ShopCategory | null;
  openingHours: unknown;
  gstCertificateUrl: string | null;
  tradeLicenseUrl: string | null;
  panCardUrl: string | null;
  udyamRegistrationUrl: string | null;
  latitude: string | null;
  longitude: string | null;
  googleMapsPlaceId: string | null;
  googleMapsUrl: string | null;
  addressConfirmed: boolean;
  shopFrontPhotoUrl: string | null;
  shopInsidePhotoUrl: string | null;
  ownerSelfieInShopUrl: string | null;
  bankAccountNumber: string | null;
  bankIfsc: string | null;
  upiId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type VerificationPatch = Partial<{
  ownerFullName: string;
  mobile: string;
  email: string;
  shopName: string;
  shopAddressFull: string;
  shopPinCode: string;
  shopCategory: ShopCategory;
  openingHours: string | unknown[] | Record<string, unknown>;
  gstCertificateUrl: string | null;
  tradeLicenseUrl: string | null;
  panCardUrl: string | null;
  udyamRegistrationUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  googleMapsPlaceId: string | null;
  googleMapsUrl: string | null;
  addressConfirmed: boolean;
  shopFrontPhotoUrl: string | null;
  shopInsidePhotoUrl: string | null;
  ownerSelfieInShopUrl: string | null;
  bankAccountNumber: string;
  bankIfsc: string;
  upiId: string;
}>;

export async function getOwnerVerification(
  storeId: string,
): Promise<{ verification: ShopOwnerVerification | null }> {
  return scanpayRequest(`/stores/${storeId}/owner-verification`);
}

export async function patchOwnerVerification(
  storeId: string,
  body: VerificationPatch,
): Promise<{ verification: ShopOwnerVerification }> {
  return scanpayRequest(`/stores/${storeId}/owner-verification`, { method: "PATCH", json: body });
}

export async function sendOwnerVerificationOtp(
  storeId: string,
  mobile: string,
): Promise<{ ok: true; expiresAt: string; devOtp?: string }> {
  return scanpayRequest(`/stores/${storeId}/owner-verification/send-otp`, {
    method: "POST",
    json: { mobile },
  });
}

export async function verifyOwnerVerificationOtp(
  storeId: string,
  body: { mobile: string; otp: string },
): Promise<{ verification: ShopOwnerVerification }> {
  return scanpayRequest(`/stores/${storeId}/owner-verification/verify-otp`, {
    method: "POST",
    json: body,
  });
}

export async function submitOwnerVerification(
  storeId: string,
): Promise<{ verification: ShopOwnerVerification }> {
  return scanpayRequest(`/stores/${storeId}/owner-verification/submit`, { method: "POST" });
}

export type VerificationUpload = {
  kind: VerificationUploadKind;
  bucket: string;
  path: string;
  publicUrl: string | null;
};

export async function uploadVerificationFile(
  storeId: string,
  file: File,
  kind: VerificationUploadKind,
): Promise<{ upload: VerificationUpload }> {
  const fd = new FormData();
  fd.set("file", file);
  fd.set("kind", kind);
  const url = `${getScanPayApiBase()}/stores/${storeId}/owner-verification/uploads`;
  const headers = mergeRequestHeaders(await authHeaders());
  const res = await fetch(url, { method: "POST", headers, body: fd });
  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text) as unknown;
    } catch {
      parsed = { raw: text };
    }
  }
  if (!res.ok) {
    throw new ApiError(errMessage(res.status, parsed, new URL(url).pathname), res.status, parsed);
  }
  return parsed as { upload: VerificationUpload };
}
