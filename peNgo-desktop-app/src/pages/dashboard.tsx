import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Badge } from "@/components/ui/badge";
import { useShop } from "@/lib/shop-context";
import { ApiError, getHealth, listStoreProducts } from "@/lib/scanpay-api";

export function DashboardPage() {
  const { selectedStoreId, selectedStore } = useShop();
  const [healthOk, setHealthOk] = useState<boolean | null>(null);
  const [productTotal, setProductTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      try {
        const h = await getHealth();
        setHealthOk(!!h.ok);
      } catch {
        setHealthOk(false);
      }
      if (!selectedStoreId) {
        setProductTotal(null);
        return;
      }
      const res = await listStoreProducts(selectedStoreId, { page: 1, limit: 1, status: "ACTIVE" });
      setProductTotal(res.total);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not load catalog count");
      setProductTotal(null);
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <AdminLayout title="Dashboard" subtitle="Overview of your store (ScanPay API)">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-500">API health</p>
          <p className="mt-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            {healthOk === null ? "…" : healthOk ? "OK" : "Unreachable"}
          </p>
          {healthOk === false ? (
            <p className="mt-2 text-xs text-zinc-500">Check VITE_SCANPAY_API_BASE and that the backend is running.</p>
          ) : null}
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-500">Active products</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">
            {!selectedStoreId ? "—" : loading ? "…" : (productTotal ?? "—")}
          </p>
          <p className="mt-1 truncate text-xs text-zinc-500">{selectedStore?.name ?? "No store selected"}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-500">Transactions</p>
          <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
            Listing by store is not in the API yet. Look up by id or QR token.
          </p>
          <Link
            to="/orders"
            className="mt-3 inline-block text-sm font-medium text-violet-600 hover:underline dark:text-violet-400"
          >
            Open transaction lookup →
          </Link>
        </div>
      </div>

      <div className="mt-8 rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Contract</h2>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          Endpoints follow <code className="rounded bg-zinc-100 px-1 dark:bg-zinc-800">admin_api.md</code> — stores,
          catalog products, catalog images, and single-transaction reads/updates.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge variant="outline">GET /health</Badge>
          <Badge variant="outline">GET /stores</Badge>
          <Badge variant="outline">GET /stores/:id/products</Badge>
          <Badge variant="outline">GET /transactions/:id</Badge>
        </div>
      </div>
    </AdminLayout>
  );
}
