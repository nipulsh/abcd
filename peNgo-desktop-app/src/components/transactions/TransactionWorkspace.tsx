import { useState } from "react";
import { toast } from "sonner";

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
import {
  ApiError,
  type TransactionPaymentMethod,
  type TransactionRecord,
  type TransactionStatus,
  getTransaction,
  getTransactionByQrToken,
  patchTransactionStatus,
  postTransactionPaymentWebhook,
} from "@/lib/scanpay-api";

function formatIso(iso: string | null) {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

function TxStatusBadge({ status }: { status: TransactionStatus }) {
  const map: Record<TransactionStatus, "default" | "success" | "danger" | "warning"> = {
    PENDING: "warning",
    COMPLETED: "success",
    VOID: "danger",
  };
  return <Badge variant={map[status]}>{status}</Badge>;
}

export function TransactionWorkspace({ showWebhook }: { showWebhook: boolean }) {
  const [idInput, setIdInput] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [tx, setTx] = useState<TransactionRecord | null>(null);
  const [loading, setLoading] = useState(false);

  const [patchStatus, setPatchStatus] = useState<TransactionStatus>("COMPLETED");
  const [patchMethod, setPatchMethod] = useState<TransactionPaymentMethod>("CARD");
  const [extId, setExtId] = useState("");

  const [whExtId, setWhExtId] = useState("");
  const [whStatus, setWhStatus] = useState<"COMPLETED" | "VOID">("COMPLETED");
  const [whMethod, setWhMethod] = useState<TransactionPaymentMethod>("CARD");

  async function loadById() {
    const id = idInput.trim();
    if (!id) {
      toast.error("Enter a transaction id");
      return;
    }
    setLoading(true);
    try {
      const { transaction } = await getTransaction(id);
      setTx(transaction);
      toast.success("Transaction loaded");
    } catch (e) {
      setTx(null);
      toast.error(e instanceof ApiError ? e.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  }

  async function loadByQr() {
    const t = qrInput.trim();
    if (!t) {
      toast.error("Enter a QR token");
      return;
    }
    setLoading(true);
    try {
      const { transaction } = await getTransactionByQrToken(t);
      setTx(transaction);
      toast.success("Transaction loaded");
    } catch (e) {
      setTx(null);
      toast.error(e instanceof ApiError ? e.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  }

  async function applyPatch() {
    if (!tx) return;
    setLoading(true);
    try {
      const body: {
        status: TransactionStatus;
        paymentMethod?: TransactionPaymentMethod;
        externalTxId?: string;
      } = { status: patchStatus };
      if (patchMethod) body.paymentMethod = patchMethod;
      const e = extId.trim();
      if (e) body.externalTxId = e;
      const { transaction } = await patchTransactionStatus(tx.id, body);
      setTx(transaction);
      toast.success("Status updated");
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Update failed");
    } finally {
      setLoading(false);
    }
  }

  async function runWebhook() {
    if (!tx) return;
    const e = whExtId.trim();
    if (!e) {
      toast.error("externalTxId is required for webhook");
      return;
    }
    setLoading(true);
    try {
      const { transaction } = await postTransactionPaymentWebhook(tx.id, {
        externalTxId: e,
        status: whStatus,
        paymentMethod: whMethod,
      });
      setTx(transaction);
      toast.success("Webhook applied");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Webhook failed");
    } finally {
      setLoading(false);
    }
  }

  const canPatch = tx && tx.status === "PENDING";

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        The ScanPay API does not list transactions by store yet. Load one transaction by{" "}
        <strong className="text-zinc-800 dark:text-zinc-200">id</strong> or{" "}
        <strong className="text-zinc-800 dark:text-zinc-200">QR token</strong> (see admin_api.md).
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <Label className="text-xs uppercase text-zinc-500">By transaction id</Label>
          <div className="mt-2 flex gap-2">
            <Input
              placeholder="UUID"
              value={idInput}
              onChange={(e) => setIdInput(e.target.value)}
              className="font-mono text-xs"
            />
            <Button type="button" disabled={loading} onClick={() => void loadById()}>
              Load
            </Button>
          </div>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <Label className="text-xs uppercase text-zinc-500">By QR token</Label>
          <div className="mt-2 flex gap-2">
            <Input
              placeholder="Token"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              className="font-mono text-xs"
            />
            <Button type="button" disabled={loading} onClick={() => void loadByQr()}>
              Load
            </Button>
          </div>
        </div>
      </div>

      {tx ? (
        <div className="space-y-6 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Transaction</h2>
            <TxStatusBadge status={tx.status} />
          </div>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-zinc-500">Id</dt>
              <dd className="mt-0.5 font-mono text-xs break-all text-zinc-900 dark:text-zinc-100">{tx.id}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Cart</dt>
              <dd className="mt-0.5 font-mono text-xs break-all text-zinc-900 dark:text-zinc-100">{tx.cartId}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">QR token</dt>
              <dd className="mt-0.5 font-mono text-xs break-all text-zinc-900 dark:text-zinc-100">{tx.qrToken}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Total</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-zinc-900 dark:text-zinc-100">{tx.totalAmount}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Payment method</dt>
              <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{tx.paymentMethod ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">External tx id</dt>
              <dd className="mt-0.5 break-all text-zinc-900 dark:text-zinc-100">{tx.externalTxId ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Paid at</dt>
              <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{formatIso(tx.paidAt)}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Created</dt>
              <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{formatIso(tx.createdAt)}</dd>
            </div>
          </dl>

          {canPatch ? (
            <div className="border-t border-zinc-100 pt-6 dark:border-zinc-800">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                PATCH /transactions/…/status
              </h3>
              <p className="mt-1 text-xs text-zinc-500">
                Not allowed once COMPLETED or VOID (server returns 409). Use PENDING → COMPLETED / VOID.
              </p>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="w-40 space-y-2">
                  <Label>Status</Label>
                  <Select value={patchStatus} onValueChange={(v) => setPatchStatus(v as TransactionStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PENDING">PENDING</SelectItem>
                      <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                      <SelectItem value="VOID">VOID</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-40 space-y-2">
                  <Label>Payment method</Label>
                  <Select value={patchMethod} onValueChange={(v) => setPatchMethod(v as TransactionPaymentMethod)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">CASH</SelectItem>
                      <SelectItem value="CARD">CARD</SelectItem>
                      <SelectItem value="MOBILE">MOBILE</SelectItem>
                      <SelectItem value="QR_CODE">QR_CODE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="min-w-[12rem] flex-1 space-y-2">
                  <Label>externalTxId (optional)</Label>
                  <Input value={extId} onChange={(e) => setExtId(e.target.value)} className="font-mono text-xs" />
                </div>
                <Button type="button" disabled={loading} onClick={() => void applyPatch()}>
                  Apply patch
                </Button>
              </div>
            </div>
          ) : null}

          {showWebhook && tx.status === "PENDING" ? (
            <div className="border-t border-zinc-100 pt-6 dark:border-zinc-800">
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                POST /transactions/…/payment-webhook
              </h3>
              <p className="mt-1 text-xs text-zinc-500">Simulate PSP callback while transaction is PENDING.</p>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <div className="min-w-[12rem] flex-1 space-y-2">
                  <Label>externalTxId *</Label>
                  <Input value={whExtId} onChange={(e) => setWhExtId(e.target.value)} className="font-mono text-xs" />
                </div>
                <div className="w-36 space-y-2">
                  <Label>status</Label>
                  <Select value={whStatus} onValueChange={(v) => setWhStatus(v as "COMPLETED" | "VOID")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COMPLETED">COMPLETED</SelectItem>
                      <SelectItem value="VOID">VOID</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="w-40 space-y-2">
                  <Label>paymentMethod</Label>
                  <Select value={whMethod} onValueChange={(v) => setWhMethod(v as TransactionPaymentMethod)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">CASH</SelectItem>
                      <SelectItem value="CARD">CARD</SelectItem>
                      <SelectItem value="MOBILE">MOBILE</SelectItem>
                      <SelectItem value="QR_CODE">QR_CODE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="button" variant="secondary" disabled={loading} onClick={() => void runWebhook()}>
                  Send webhook
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
