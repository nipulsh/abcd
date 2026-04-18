/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** ScanPay backend origin, e.g. `http://localhost:3000` (no trailing slash). */
  readonly VITE_SCANPAY_API_BASE?: string;
  /** Supabase project URL, e.g. `https://xyz.supabase.co`. */
  readonly VITE_SUPABASE_URL?: string;
  /** Supabase anon (public) key. */
  readonly VITE_SUPABASE_ANON_KEY?: string;
  /** Optional Google Maps key used by the verification wizard. */
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

