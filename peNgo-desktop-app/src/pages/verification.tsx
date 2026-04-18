import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  Image as ImageIcon,
  Loader2,
  MapPin,
  Send,
  ShieldCheck,
  Store as StoreIcon,
  Upload,
  UserCircle,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useShop } from "@/lib/shop-context";
import { cn } from "@/lib/utils";
import {
  ApiError,
  getOwnerVerification,
  patchOwnerVerification,
  sendOwnerVerificationOtp,
  submitOwnerVerification,
  uploadVerificationFile,
  verifyOwnerVerificationOtp,
  type ShopCategory,
  type ShopOwnerVerification,
  type VerificationPatch,
  type VerificationStatus,
  type VerificationUploadKind,
} from "@/lib/scanpay-api";

// ─────────────────────────────────────────────────────────────────────────────
// Step model
// ─────────────────────────────────────────────────────────────────────────────

type StepKey = "basic" | "business" | "documents" | "location" | "shop-proof" | "payment" | "review";

const STEPS: { key: StepKey; label: string; icon: typeof UserCircle }[] = [
  { key: "basic", label: "Basic details", icon: UserCircle },
  { key: "business", label: "Business", icon: StoreIcon },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "location", label: "Location", icon: MapPin },
  { key: "shop-proof", label: "Shop proof", icon: ImageIcon },
  { key: "payment", label: "Payment", icon: CreditCard },
  { key: "review", label: "Review", icon: ClipboardCheck },
];

const SHOP_CATEGORIES: { value: ShopCategory; label: string }[] = [
  { value: "GROCERY", label: "Grocery" },
  { value: "CLOTHING", label: "Clothing" },
  { value: "ELECTRONICS", label: "Electronics" },
  { value: "RESTAURANT", label: "Restaurant" },
  { value: "PHARMACY", label: "Pharmacy" },
  { value: "HARDWARE", label: "Hardware" },
  { value: "BEAUTY", label: "Beauty" },
  { value: "SERVICES", label: "Services" },
  { value: "OTHER", label: "Other" },
];

function statusTone(status: VerificationStatus): string {
  switch (status) {
    case "DRAFT":
      return "border-zinc-300 bg-zinc-50 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200";
    case "SUBMITTED":
      return "border-sky-300 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-200";
    case "UNDER_REVIEW":
      return "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200";
    case "APPROVED":
      return "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200";
    case "REJECTED":
      return "border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200";
  }
}

const EMPTY_OPENING_HOURS =
  "Mon–Sat: 9:00 AM – 9:00 PM\nSun: 10:00 AM – 6:00 PM";

// ─────────────────────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────────────────────

export function VerificationPage() {
  const { selectedStoreId, selectedStore } = useShop();
  const [verification, setVerification] = useState<ShopOwnerVerification | null>(null);
  const [loading, setLoading] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const refresh = useCallback(async () => {
    if (!selectedStoreId) {
      setVerification(null);
      return;
    }
    setLoading(true);
    try {
      const { verification: v } = await getOwnerVerification(selectedStoreId);
      setVerification(v);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not load verification");
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const editable = !verification || verification.status === "DRAFT" || verification.status === "REJECTED";

  if (!selectedStoreId) {
    return (
      <AdminLayout title="Shop verification" subtitle="KYC for the selected store">
        <EmptyState
          icon={ShieldCheck}
          title="Select or create a store"
          body="Use the store switcher in the header to pick a store, then come back here to start KYC."
        />
      </AdminLayout>
    );
  }

  const currentStep = STEPS[stepIndex];

  return (
    <AdminLayout
      title="Shop owner verification"
      subtitle={selectedStore ? `Onboarding for ${selectedStore.name}` : "Onboarding"}
    >
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="space-y-3">
          <StatusCard verification={verification} loading={loading} />
          <Stepper stepIndex={stepIndex} setStepIndex={setStepIndex} verification={verification} />
        </aside>

        <section className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
          <div className="mb-5 flex items-center gap-3">
            <currentStep.icon className="h-5 w-5 text-violet-600 dark:text-violet-400" />
            <div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
                {currentStep.label}
              </h2>
              <p className="text-xs text-zinc-500">
                Step {stepIndex + 1} of {STEPS.length}
              </p>
            </div>
          </div>

          {!editable && verification ? (
            <div className="mb-5 rounded-md border border-sky-300 bg-sky-50 px-3 py-2 text-sm text-sky-900 dark:border-sky-800 dark:bg-sky-950 dark:text-sky-100">
              This verification is <strong>{verification.status}</strong> and is now read-only.
              {verification.status === "REJECTED" && verification.rejectionReason
                ? ` Reason: ${verification.rejectionReason}`
                : null}
            </div>
          ) : null}

          <StepContent
            stepKey={currentStep.key}
            storeId={selectedStoreId}
            verification={verification}
            editable={editable}
            onUpdate={(v) => setVerification(v)}
          />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              disabled={stepIndex === 0}
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            {stepIndex < STEPS.length - 1 ? (
              <Button type="button" onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))}>
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <SubmitButton
                storeId={selectedStoreId}
                verification={verification}
                editable={editable}
                onUpdate={(v) => setVerification(v)}
              />
            )}
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Status card / Stepper
// ─────────────────────────────────────────────────────────────────────────────

function StatusCard({
  verification,
  loading,
}: {
  verification: ShopOwnerVerification | null;
  loading: boolean;
}) {
  const status: VerificationStatus = verification?.status ?? "DRAFT";
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-xl border px-4 py-3 text-sm",
        statusTone(status),
      )}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <ShieldCheck className="h-4 w-4" />
      )}
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide opacity-80">Status</div>
        <div className="text-sm font-semibold">{status.replace("_", " ")}</div>
      </div>
    </div>
  );
}

function Stepper({
  stepIndex,
  setStepIndex,
  verification,
}: {
  stepIndex: number;
  setStepIndex: (i: number) => void;
  verification: ShopOwnerVerification | null;
}) {
  const completion = useMemo(() => stepCompletion(verification), [verification]);
  return (
    <ol className="space-y-1 rounded-xl border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900">
      {STEPS.map((step, i) => {
        const active = i === stepIndex;
        const done = completion[step.key];
        return (
          <li key={step.key}>
            <button
              type="button"
              onClick={() => setStepIndex(i)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                active
                  ? "bg-violet-50 text-violet-900 dark:bg-violet-950/50 dark:text-violet-100"
                  : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full border text-xs font-semibold",
                  done
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : active
                    ? "border-violet-500 bg-violet-500 text-white"
                    : "border-zinc-300 bg-white text-zinc-600 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
                )}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className="flex-1 truncate">{step.label}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function stepCompletion(v: ShopOwnerVerification | null): Record<StepKey, boolean> {
  if (!v) {
    return {
      basic: false,
      business: false,
      documents: false,
      location: false,
      "shop-proof": false,
      payment: false,
      review: false,
    };
  }
  const hasOpeningHours = (() => {
    const oh = v.openingHours;
    if (!oh) return false;
    if (typeof oh === "string") return oh.trim().length > 0;
    if (Array.isArray(oh)) return oh.length > 0;
    if (typeof oh === "object") return Object.keys(oh).length > 0;
    return false;
  })();
  const hasOneDoc = Boolean(
    v.gstCertificateUrl || v.tradeLicenseUrl || v.panCardUrl || v.udyamRegistrationUrl,
  );
  return {
    basic: Boolean(v.ownerFullName && v.email && v.mobile && v.mobileOtpVerified),
    business: Boolean(
      v.shopName && v.shopAddressFull && v.shopPinCode && v.shopCategory && hasOpeningHours,
    ),
    documents: hasOneDoc,
    location: Boolean(
      v.latitude && v.longitude && v.addressConfirmed && (v.googleMapsPlaceId || v.googleMapsUrl),
    ),
    "shop-proof": Boolean(v.shopFrontPhotoUrl && v.shopInsidePhotoUrl),
    payment: Boolean(v.bankAccountNumber && v.bankIfsc && v.upiId),
    review: v.status !== "DRAFT" && v.status !== "REJECTED",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Step renderer
// ─────────────────────────────────────────────────────────────────────────────

type StepProps = {
  storeId: string;
  verification: ShopOwnerVerification | null;
  editable: boolean;
  onUpdate: (v: ShopOwnerVerification) => void;
};

function StepContent({ stepKey, ...rest }: StepProps & { stepKey: StepKey }) {
  switch (stepKey) {
    case "basic":
      return <BasicStep {...rest} />;
    case "business":
      return <BusinessStep {...rest} />;
    case "documents":
      return <DocumentsStep {...rest} />;
    case "location":
      return <LocationStep {...rest} />;
    case "shop-proof":
      return <ShopProofStep {...rest} />;
    case "payment":
      return <PaymentStep {...rest} />;
    case "review":
      return <ReviewStep {...rest} />;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Basic details
// ─────────────────────────────────────────────────────────────────────────────

function BasicStep({ storeId, verification, editable, onUpdate }: StepProps) {
  const [ownerFullName, setOwnerFullName] = useState(verification?.ownerFullName ?? "");
  const [email, setEmail] = useState(verification?.email ?? "");
  const [mobile, setMobile] = useState(verification?.mobile ?? "");
  const [otp, setOtp] = useState("");
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null);
  const [savingNames, setSavingNames] = useState(false);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setOwnerFullName(verification?.ownerFullName ?? "");
    setEmail(verification?.email ?? "");
    setMobile(verification?.mobile ?? "");
  }, [verification]);

  async function saveBasics() {
    if (!editable) return;
    setSavingNames(true);
    try {
      const patch: VerificationPatch = {};
      if (ownerFullName.trim()) patch.ownerFullName = ownerFullName.trim();
      if (email.trim()) patch.email = email.trim();
      if (mobile.trim()) patch.mobile = mobile.trim();
      if (Object.keys(patch).length === 0) return;
      const { verification: v } = await patchOwnerVerification(storeId, patch);
      onUpdate(v);
      toast.success("Saved");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not save");
    } finally {
      setSavingNames(false);
    }
  }

  async function sendOtp() {
    if (!mobile.trim()) {
      toast.error("Enter a mobile number first");
      return;
    }
    setSending(true);
    try {
      if (mobile.trim() !== verification?.mobile) {
        const { verification: v } = await patchOwnerVerification(storeId, { mobile: mobile.trim() });
        onUpdate(v);
      }
      const res = await sendOwnerVerificationOtp(storeId, mobile.trim());
      setOtpExpiresAt(res.expiresAt);
      toast.success(res.devOtp ? `OTP sent (dev: ${res.devOtp})` : "OTP sent");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not send OTP");
    } finally {
      setSending(false);
    }
  }

  async function verifyOtp() {
    if (!/^[0-9]{6}$/.test(otp)) {
      toast.error("Enter the 6-digit OTP");
      return;
    }
    setVerifying(true);
    try {
      const { verification: v } = await verifyOwnerVerificationOtp(storeId, {
        mobile: mobile.trim(),
        otp,
      });
      onUpdate(v);
      setOtp("");
      toast.success("Mobile verified");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Invalid or expired OTP");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name">
          <Input
            value={ownerFullName}
            onChange={(e) => setOwnerFullName(e.target.value)}
            placeholder="As on PAN / ID"
            maxLength={200}
            disabled={!editable}
            onBlur={() => void saveBasics()}
          />
        </Field>
        <Field label="Email">
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@yourshop.com"
            maxLength={320}
            disabled={!editable}
            onBlur={() => void saveBasics()}
          />
        </Field>
      </div>

      <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[180px]">
            <Label className="text-xs">Mobile</Label>
            <Input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="10-digit number"
              disabled={!editable || sending || verifying}
              className="mt-1"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            disabled={!editable || sending || !mobile.trim()}
            onClick={() => void sendOtp()}
          >
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Send OTP
          </Button>
        </div>

        {verification?.mobileOtpVerified ? (
          <div className="mt-3 inline-flex items-center gap-2 rounded-md bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Mobile verified
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[140px]">
              <Label className="text-xs">OTP</Label>
              <Input
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
                inputMode="numeric"
                disabled={!editable || verifying}
                className="mt-1"
              />
              {otpExpiresAt ? (
                <p className="mt-1 text-xs text-zinc-500">
                  Expires at {new Date(otpExpiresAt).toLocaleTimeString()}
                </p>
              ) : null}
            </div>
            <Button
              type="button"
              disabled={!editable || verifying || otp.length !== 6}
              onClick={() => void verifyOtp()}
            >
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Verify
            </Button>
          </div>
        )}
      </div>

      {savingNames ? <p className="text-xs text-zinc-500">Saving…</p> : null}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Business details
// ─────────────────────────────────────────────────────────────────────────────

function BusinessStep({ storeId, verification, editable, onUpdate }: StepProps) {
  const [shopName, setShopName] = useState(verification?.shopName ?? "");
  const [shopAddressFull, setShopAddressFull] = useState(verification?.shopAddressFull ?? "");
  const [shopPinCode, setShopPinCode] = useState(verification?.shopPinCode ?? "");
  const [shopCategory, setShopCategory] = useState<ShopCategory | "">(verification?.shopCategory ?? "");
  const [openingHours, setOpeningHours] = useState<string>(() => openingHoursToString(verification?.openingHours));

  useEffect(() => {
    setShopName(verification?.shopName ?? "");
    setShopAddressFull(verification?.shopAddressFull ?? "");
    setShopPinCode(verification?.shopPinCode ?? "");
    setShopCategory(verification?.shopCategory ?? "");
    setOpeningHours(openingHoursToString(verification?.openingHours));
  }, [verification]);

  async function save(patch: VerificationPatch) {
    if (!editable || Object.keys(patch).length === 0) return;
    try {
      const { verification: v } = await patchOwnerVerification(storeId, patch);
      onUpdate(v);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not save");
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Shop name">
        <Input
          value={shopName}
          onChange={(e) => setShopName(e.target.value)}
          maxLength={512}
          disabled={!editable}
          onBlur={() => void save({ shopName: shopName.trim() })}
        />
      </Field>
      <Field label="Shop category">
        <Select
          value={shopCategory || undefined}
          onValueChange={(v) => {
            const next = v as ShopCategory;
            setShopCategory(next);
            void save({ shopCategory: next });
          }}
          disabled={!editable}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            {SHOP_CATEGORIES.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field label="Address" className="sm:col-span-2">
        <Textarea
          value={shopAddressFull}
          onChange={(e) => setShopAddressFull(e.target.value)}
          rows={3}
          maxLength={5000}
          placeholder="Full street address"
          disabled={!editable}
          onBlur={() => void save({ shopAddressFull: shopAddressFull.trim() })}
        />
      </Field>
      <Field label="PIN code">
        <Input
          value={shopPinCode}
          onChange={(e) => setShopPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
          placeholder="6 digits"
          inputMode="numeric"
          maxLength={6}
          disabled={!editable}
          onBlur={() => void save({ shopPinCode })}
        />
      </Field>
      <Field label="Opening hours" className="sm:col-span-2">
        <Textarea
          value={openingHours}
          onChange={(e) => setOpeningHours(e.target.value)}
          rows={3}
          placeholder={EMPTY_OPENING_HOURS}
          disabled={!editable}
          onBlur={() => void save({ openingHours: openingHours.trim() })}
        />
        <p className="mt-1 text-xs text-zinc-500">
          Free text or JSON. Required (non-empty) before submission.
        </p>
      </Field>
    </div>
  );
}

function openingHoursToString(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "";
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Documents
// ─────────────────────────────────────────────────────────────────────────────

function DocumentsStep({ storeId, verification, editable, onUpdate }: StepProps) {
  const docs: { kind: VerificationUploadKind; field: keyof ShopOwnerVerification; label: string; hint: string }[] = [
    { kind: "GST_CERTIFICATE", field: "gstCertificateUrl", label: "GST certificate", hint: "PDF or image" },
    { kind: "TRADE_LICENSE", field: "tradeLicenseUrl", label: "Shop / trade license", hint: "PDF or image" },
    { kind: "PAN_CARD", field: "panCardUrl", label: "PAN card", hint: "Image or PDF" },
    { kind: "UDYAM_REGISTRATION", field: "udyamRegistrationUrl", label: "Udyam registration", hint: "PDF" },
  ];

  const oneDone =
    verification?.gstCertificateUrl ||
    verification?.tradeLicenseUrl ||
    verification?.panCardUrl ||
    verification?.udyamRegistrationUrl;

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
        At least one document is required. Upload more for faster review.
        {oneDone ? (
          <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            <CheckCircle2 className="h-3 w-3" /> 1+ uploaded
          </span>
        ) : null}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {docs.map((d) => (
          <UploadField
            key={d.kind}
            storeId={storeId}
            kind={d.kind}
            label={d.label}
            hint={d.hint}
            currentUrl={(verification?.[d.field] as string | null) ?? null}
            patchField={d.field as keyof VerificationPatch}
            editable={editable}
            onUpdate={onUpdate}
            accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Location
// ─────────────────────────────────────────────────────────────────────────────

function LocationStep({ storeId, verification, editable, onUpdate }: StepProps) {
  const [latitude, setLatitude] = useState<string>(verification?.latitude ?? "");
  const [longitude, setLongitude] = useState<string>(verification?.longitude ?? "");
  const [googleMapsUrl, setGoogleMapsUrl] = useState(verification?.googleMapsUrl ?? "");
  const [googleMapsPlaceId, setGoogleMapsPlaceId] = useState(verification?.googleMapsPlaceId ?? "");
  const [addressConfirmed, setAddressConfirmed] = useState(verification?.addressConfirmed ?? false);
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    setLatitude(verification?.latitude ?? "");
    setLongitude(verification?.longitude ?? "");
    setGoogleMapsUrl(verification?.googleMapsUrl ?? "");
    setGoogleMapsPlaceId(verification?.googleMapsPlaceId ?? "");
    setAddressConfirmed(verification?.addressConfirmed ?? false);
  }, [verification]);

  async function save(patch: VerificationPatch) {
    if (!editable || Object.keys(patch).length === 0) return;
    try {
      const { verification: v } = await patchOwnerVerification(storeId, patch);
      onUpdate(v);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not save");
    }
  }

  function captureGps() {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocation not available in this browser");
      return;
    }
    setCapturing(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLatitude(String(lat));
        setLongitude(String(lng));
        const url = `https://www.google.com/maps?q=${lat},${lng}`;
        setGoogleMapsUrl(url);
        void save({ latitude: lat, longitude: lng, googleMapsUrl: url });
        toast.success("Location captured");
        setCapturing(false);
      },
      (err) => {
        toast.error(err.message || "Could not access location");
        setCapturing(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <Button type="button" variant="outline" onClick={captureGps} disabled={!editable || capturing}>
          {capturing ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />}
          Capture GPS
        </Button>
        <p className="text-xs text-zinc-500">
          Uses your device location. Coordinates are stored as decimal strings.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Latitude">
          <Input
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="e.g. 12.971599"
            disabled={!editable}
            onBlur={() => void save({ latitude: latitude ? Number(latitude) : null })}
          />
        </Field>
        <Field label="Longitude">
          <Input
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="e.g. 77.594566"
            disabled={!editable}
            onBlur={() => void save({ longitude: longitude ? Number(longitude) : null })}
          />
        </Field>
        <Field label="Google Maps URL" className="sm:col-span-2">
          <Input
            value={googleMapsUrl}
            onChange={(e) => setGoogleMapsUrl(e.target.value)}
            placeholder="https://www.google.com/maps?q=lat,lng"
            disabled={!editable}
            onBlur={() => void save({ googleMapsUrl: googleMapsUrl.trim() || null })}
          />
        </Field>
        <Field label="Google Maps Place ID (optional)" className="sm:col-span-2">
          <Input
            value={googleMapsPlaceId}
            onChange={(e) => setGoogleMapsPlaceId(e.target.value)}
            placeholder="ChIJ…"
            disabled={!editable}
            onBlur={() => void save({ googleMapsPlaceId: googleMapsPlaceId.trim() || null })}
          />
        </Field>
      </div>

      <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <div>
          <Label htmlFor="address-confirmed">Address confirmed</Label>
          <p className="text-xs text-zinc-500">
            I confirm the captured location matches the shop address.
          </p>
        </div>
        <Switch
          id="address-confirmed"
          checked={addressConfirmed}
          onCheckedChange={(v) => {
            setAddressConfirmed(v);
            void save({ addressConfirmed: v });
          }}
          disabled={!editable}
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Shop proof
// ─────────────────────────────────────────────────────────────────────────────

function ShopProofStep({ storeId, verification, editable, onUpdate }: StepProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <UploadField
        storeId={storeId}
        kind="SHOP_FRONT"
        label="Shop front photo"
        hint="With signboard visible"
        currentUrl={verification?.shopFrontPhotoUrl ?? null}
        patchField="shopFrontPhotoUrl"
        editable={editable}
        onUpdate={onUpdate}
        accept="image/jpeg,image/png,image/webp,image/gif"
        preview
        required
      />
      <UploadField
        storeId={storeId}
        kind="SHOP_INSIDE"
        label="Inside shop photo"
        hint="Counter or aisle"
        currentUrl={verification?.shopInsidePhotoUrl ?? null}
        patchField="shopInsidePhotoUrl"
        editable={editable}
        onUpdate={onUpdate}
        accept="image/jpeg,image/png,image/webp,image/gif"
        preview
        required
      />
      <UploadField
        storeId={storeId}
        kind="OWNER_SELFIE"
        label="Owner selfie in shop (optional)"
        hint="Helps faster review"
        currentUrl={verification?.ownerSelfieInShopUrl ?? null}
        patchField="ownerSelfieInShopUrl"
        editable={editable}
        onUpdate={onUpdate}
        accept="image/jpeg,image/png,image/webp,image/gif"
        preview
      />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Payment details
// ─────────────────────────────────────────────────────────────────────────────

function PaymentStep({ storeId, verification, editable, onUpdate }: StepProps) {
  const [bankAccountNumber, setBankAccountNumber] = useState(verification?.bankAccountNumber ?? "");
  const [bankIfsc, setBankIfsc] = useState(verification?.bankIfsc ?? "");
  const [upiId, setUpiId] = useState(verification?.upiId ?? "");

  useEffect(() => {
    setBankAccountNumber(verification?.bankAccountNumber ?? "");
    setBankIfsc(verification?.bankIfsc ?? "");
    setUpiId(verification?.upiId ?? "");
  }, [verification]);

  async function save(patch: VerificationPatch) {
    if (!editable || Object.keys(patch).length === 0) return;
    try {
      const { verification: v } = await patchOwnerVerification(storeId, patch);
      onUpdate(v);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not save");
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Bank account number">
        <Input
          value={bankAccountNumber}
          onChange={(e) => setBankAccountNumber(e.target.value.replace(/\s+/g, ""))}
          maxLength={32}
          disabled={!editable}
          onBlur={() => void save({ bankAccountNumber })}
        />
      </Field>
      <Field label="IFSC code">
        <Input
          value={bankIfsc}
          onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
          placeholder="AAAA0XXXXXX"
          maxLength={11}
          disabled={!editable}
          onBlur={() => void save({ bankIfsc })}
        />
      </Field>
      <Field label="UPI ID" className="sm:col-span-2">
        <Input
          value={upiId}
          onChange={(e) => setUpiId(e.target.value)}
          placeholder="yourname@bank"
          maxLength={256}
          disabled={!editable}
          onBlur={() => void save({ upiId: upiId.trim() })}
        />
      </Field>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Step: Review
// ─────────────────────────────────────────────────────────────────────────────

function ReviewStep({ verification }: StepProps) {
  if (!verification) {
    return (
      <p className="text-sm text-zinc-600 dark:text-zinc-300">
        Nothing saved yet. Go back and complete the previous steps.
      </p>
    );
  }
  const completion = stepCompletion(verification);
  const incomplete = STEPS.slice(0, -1).filter((s) => !completion[s.key]);

  return (
    <div className="space-y-4">
      {incomplete.length > 0 ? (
        <div className="flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4" />
          <div>
            <div className="font-medium">Still missing:</div>
            <ul className="mt-1 list-disc pl-4 text-xs">
              {incomplete.map((s) => (
                <li key={s.key}>{s.label}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100">
          <CheckCircle2 className="h-4 w-4" />
          All required information looks complete. Submit when ready.
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <ReviewRow label="Owner" value={verification.ownerFullName} />
        <ReviewRow label="Email" value={verification.email} />
        <ReviewRow
          label="Mobile"
          value={
            verification.mobile
              ? `${verification.mobile} ${verification.mobileOtpVerified ? "✓" : "(unverified)"}`
              : null
          }
        />
        <ReviewRow label="Shop name" value={verification.shopName} />
        <ReviewRow label="Address" value={verification.shopAddressFull} />
        <ReviewRow label="PIN" value={verification.shopPinCode} />
        <ReviewRow label="Category" value={verification.shopCategory} />
        <ReviewRow label="Lat / lng" value={joinCoords(verification.latitude, verification.longitude)} />
        <ReviewRow label="Bank account" value={maskAccount(verification.bankAccountNumber)} />
        <ReviewRow label="IFSC" value={verification.bankIfsc} />
        <ReviewRow label="UPI" value={verification.upiId} />
        <ReviewRow
          label="Documents"
          value={
            [
              verification.gstCertificateUrl ? "GST" : null,
              verification.tradeLicenseUrl ? "Trade" : null,
              verification.panCardUrl ? "PAN" : null,
              verification.udyamRegistrationUrl ? "Udyam" : null,
            ]
              .filter(Boolean)
              .join(", ") || null
          }
        />
      </div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="rounded-md border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-800">
      <div className="text-xs uppercase tracking-wide text-zinc-500">{label}</div>
      <div className="mt-0.5 break-words text-zinc-900 dark:text-zinc-100">
        {value || <span className="text-zinc-400">—</span>}
      </div>
    </div>
  );
}

function joinCoords(lat: string | null, lng: string | null): string | null {
  if (!lat || !lng) return null;
  return `${lat}, ${lng}`;
}

function maskAccount(acc: string | null): string | null {
  if (!acc) return null;
  if (acc.length <= 4) return acc;
  return `${"•".repeat(acc.length - 4)}${acc.slice(-4)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Submit button (last step)
// ─────────────────────────────────────────────────────────────────────────────

function SubmitButton({
  storeId,
  verification,
  editable,
  onUpdate,
}: {
  storeId: string;
  verification: ShopOwnerVerification | null;
  editable: boolean;
  onUpdate: (v: ShopOwnerVerification) => void;
}) {
  const [busy, setBusy] = useState(false);

  async function onSubmit() {
    setBusy(true);
    try {
      const { verification: v } = await submitOwnerVerification(storeId);
      onUpdate(v);
      toast.success("Verification submitted for review");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not submit");
    } finally {
      setBusy(false);
    }
  }

  if (!editable) {
    return (
      <Badge variant="outline" className="px-3 py-1">
        {verification?.status ?? "—"}
      </Badge>
    );
  }

  return (
    <Button type="button" onClick={() => void onSubmit()} disabled={busy}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
      Submit for review
    </Button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Reusable bits
// ─────────────────────────────────────────────────────────────────────────────

function Field({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  body,
}: {
  icon: typeof ShieldCheck;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center dark:border-zinc-700 dark:bg-zinc-900">
      <Icon className="mx-auto h-8 w-8 text-zinc-400" />
      <h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-zinc-50">{title}</h3>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{body}</p>
    </div>
  );
}

function UploadField({
  storeId,
  kind,
  label,
  hint,
  currentUrl,
  patchField,
  editable,
  onUpdate,
  accept,
  preview,
  required,
}: {
  storeId: string;
  kind: VerificationUploadKind;
  label: string;
  hint?: string;
  currentUrl: string | null;
  patchField: keyof VerificationPatch;
  editable: boolean;
  onUpdate: (v: ShopOwnerVerification) => void;
  accept: string;
  preview?: boolean;
  required?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Max 10 MB");
      return;
    }
    setBusy(true);
    try {
      const { upload } = await uploadVerificationFile(storeId, file, kind);
      const url = upload.publicUrl ?? "";
      const { verification: v } = await patchOwnerVerification(storeId, {
        [patchField]: url,
      } as VerificationPatch);
      onUpdate(v);
      toast.success(`${label} uploaded`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  async function onClear() {
    if (!editable) return;
    try {
      const { verification: v } = await patchOwnerVerification(storeId, {
        [patchField]: null,
      } as VerificationPatch);
      onUpdate(v);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not clear");
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 p-3 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-900 dark:text-zinc-100">
            {label}
            {required ? <span className="text-red-500">*</span> : null}
            {currentUrl ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : null}
          </div>
          {hint ? <p className="text-xs text-zinc-500">{hint}</p> : null}
        </div>
        {currentUrl && editable ? (
          <button
            type="button"
            onClick={() => void onClear()}
            className="text-xs text-zinc-500 hover:underline"
          >
            Remove
          </button>
        ) : null}
      </div>

      {preview && currentUrl ? (
        <a
          href={currentUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 block aspect-video overflow-hidden rounded-md border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-800"
        >
          <img src={currentUrl} alt={label} className="h-full w-full object-cover" />
        </a>
      ) : currentUrl ? (
        <a
          href={currentUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-2 block truncate text-xs text-violet-600 hover:underline dark:text-violet-400"
        >
          {currentUrl}
        </a>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => void onPick(e)}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="mt-3 w-full"
        disabled={!editable || busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {currentUrl ? "Replace" : "Upload"}
      </Button>
    </div>
  );
}
