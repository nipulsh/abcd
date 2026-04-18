import { toast } from "sonner";
import { useCallback, useEffect, useMemo, useState } from "react";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useShop } from "@/lib/shop-context";
import { ApiError, type CatalogProduct, listStoreProducts, patchProduct } from "@/lib/scanpay-api";

function stockStatus(stock: number) {
  if (stock <= 0) return { label: "Out", variant: "danger" as const };
  if (stock < 5) return { label: "Low", variant: "warning" as const };
  return { label: "In stock", variant: "success" as const };
}

export function InventoryPage() {
  const { selectedStoreId } = useShop();
  const [rows, setRows] = useState<CatalogProduct[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!selectedStoreId) {
      setRows([]);
      return;
    }
    setLoading(true);
    try {
      const res = await listStoreProducts(selectedStoreId, { page: 1, limit: 100, status: "ACTIVE" });
      setRows(res.items);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to load inventory");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId]);

  useEffect(() => {
    void load();
  }, [load]);

  const low = useMemo(() => rows.filter((p) => p.stockQty > 0 && p.stockQty < 5).length, [rows]);
  const out = useMemo(() => rows.filter((p) => p.stockQty <= 0).length, [rows]);

  async function persistStock(id: string, stockQty: number): Promise<boolean> {
    try {
      await patchProduct(id, { stockQty });
      await load();
      return true;
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Update failed");
      await load();
      return false;
    }
  }

  function setLocalStock(id: string, stockQty: number) {
    setRows((prev) => prev.map((p) => (p.id === id ? { ...p, stockQty: Math.max(0, stockQty) } : p)));
  }

  return (
    <AdminLayout
      title="Inventory"
      subtitle={
        selectedStoreId
          ? "Stock updates call PATCH /products/:productId (ACTIVE catalog, up to 100 SKUs on this screen)"
          : "Select a store in the header"
      }
    >
      {!selectedStoreId ? (
        <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Choose a store to load inventory from the API.
        </p>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-500">SKUs tracked</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums">{loading ? "…" : rows.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-500">Low stock</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-amber-600">{low}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-500">Out of stock</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-red-600">{out}</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/80 text-xs font-medium uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right"> </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {!selectedStoreId || loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-zinc-500">
                    {!selectedStoreId ? "No store." : "Loading…"}
                  </td>
                </tr>
              ) : (
                rows.map((p) => {
                  const st = stockStatus(p.stockQty);
                  return (
                    <tr key={p.id} className="text-zinc-700 dark:text-zinc-300">
                      <td className="px-4 py-3 font-medium text-zinc-900 dark:text-zinc-100">{p.name}</td>
                      <td className="px-4 py-3 text-zinc-500">—</td>
                      <td className="px-4 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Input
                          className="h-8 w-24"
                          type="number"
                          min={0}
                          value={p.stockQty}
                          onChange={(e) => setLocalStock(p.id, Number(e.target.value))}
                          onBlur={(e) => {
                            const n = Number(e.currentTarget.value);
                            const v = Number.isNaN(n) ? 0 : Math.max(0, n);
                            void persistStock(p.id, v);
                          }}
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          type="button"
                          onClick={() => {
                            const next = p.stockQty + 10;
                            void persistStock(p.id, next).then((ok) => {
                              if (ok) toast.success(`Added 10 to ${p.name}`);
                            });
                          }}
                        >
                          +10
                        </Button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  );
}
