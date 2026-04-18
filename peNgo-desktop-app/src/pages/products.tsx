import { Pencil, Search, Trash2, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useShop } from "@/lib/shop-context";
import {
  ApiError,
  type CatalogProduct,
  type ProductStatus,
  createProduct,
  deleteProduct,
  listStoreProducts,
  patchProduct,
} from "@/lib/scanpay-api";

const PLACEHOLDER = "https://images.unsplash.com/photo-1560393469-5e69bb6df0b7?w=120&h=120&fit=crop";

type FormState = {
  name: string;
  barcode: string;
  price: string;
  description: string;
  stock: string;
  imageUrl: string;
  status: ProductStatus;
};

const emptyForm: FormState = {
  name: "",
  barcode: "",
  price: "",
  description: "",
  stock: "0",
  imageUrl: "",
  status: "ACTIVE",
};

function moneyDisplay(price: string) {
  const n = Number.parseFloat(price);
  if (Number.isNaN(n)) return price;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

export function ProductsPage() {
  const { selectedStoreId } = useShop();
  const [items, setItems] = useState<CatalogProduct[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [listStatus, setListStatus] = useState<ProductStatus>("ACTIVE");
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CatalogProduct | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const load = useCallback(async () => {
    if (!selectedStoreId) {
      setItems([]);
      setTotal(0);
      setTotalPages(0);
      return;
    }
    setLoading(true);
    try {
      const res = await listStoreProducts(selectedStoreId, { page, limit, status: listStatus });
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Failed to load products");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [selectedStoreId, page, limit, listStatus]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [selectedStoreId, listStatus]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter(
      (p) =>
        p.name.toLowerCase().includes(s) ||
        p.barcode.toLowerCase().includes(s) ||
        (p.description ?? "").toLowerCase().includes(s),
    );
  }, [items, q]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, status: "ACTIVE" });
    setOpen(true);
  }

  function openEdit(p: CatalogProduct) {
    setEditing(p);
    setForm({
      name: p.name,
      barcode: p.barcode,
      price: p.price,
      description: p.description ?? "",
      stock: String(p.stockQty),
      imageUrl: p.imageUrl ?? "",
      status: p.status,
    });
    setOpen(true);
  }

  async function save() {
    if (!selectedStoreId) return;
    const barcode = form.barcode.trim();
    const price = Number(form.price);
    const stockQty = Number(form.stock);
    if (!form.name.trim() || !barcode || Number.isNaN(price) || price <= 0) {
      toast.error("Name, barcode, and price (> 0) are required");
      return;
    }
    if (Number.isNaN(stockQty) || stockQty < 0) {
      toast.error("Stock must be a number ≥ 0");
      return;
    }
    try {
      if (editing) {
        await patchProduct(editing.id, {
          barcode,
          name: form.name.trim(),
          price,
          description: form.description.trim() || null,
          imageUrl: form.imageUrl.trim() === "" ? "" : form.imageUrl.trim(),
          stockQty,
          status: form.status,
        });
        toast.success("Product updated");
      } else {
        await createProduct(selectedStoreId, {
          barcode,
          name: form.name.trim(),
          price,
          description: form.description.trim() || undefined,
          imageUrl: form.imageUrl.trim() || undefined,
          stockQty,
        });
        toast.success("Product created");
      }
      setOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Save failed");
    }
  }

  async function remove(p: CatalogProduct) {
    if (!confirm(`Delete “${p.name}”?`)) return;
    try {
      await deleteProduct(p.id);
      toast.success("Product deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Delete failed");
    }
  }

  const subtitle = selectedStoreId
    ? `${total} items in catalog (${listStatus}) · page ${page} of ${Math.max(1, totalPages)}`
    : "Select a store to manage the catalog";

  return (
    <AdminLayout title="Products" subtitle={subtitle}>
      {!selectedStoreId ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Choose a store from the header, or create one with <strong>New store</strong>.
        </p>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              placeholder="Search name, barcode, description…"
              className="pl-9"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select value={listStatus} onValueChange={(v) => setListStatus(v as ProductStatus)}>
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
                <SelectItem value="DISCONTINUED">DISCONTINUED</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button type="button" onClick={openCreate} disabled={!selectedStoreId || loading}>
          Add product
        </Button>
      </div>

      {selectedStoreId && totalPages > 1 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            Page {page} / {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="border-b border-zinc-100 bg-zinc-50/80 text-xs font-medium uppercase text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Barcode</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {!selectedStoreId ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                    No store selected.
                  </td>
                </tr>
              ) : loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                    Loading…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                    No products match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="text-zinc-700 dark:text-zinc-300">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.imageUrl || PLACEHOLDER}
                          alt=""
                          className="h-10 w-10 rounded-md object-cover ring-1 ring-zinc-200 dark:ring-zinc-700"
                        />
                        <span className="font-medium text-zinc-900 dark:text-zinc-100">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{p.barcode}</td>
                    <td className="px-4 py-3">
                      <Badge variant="secondary">{p.status}</Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">{moneyDisplay(p.price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 tabular-nums">
                        {p.stockQty}
                        {p.stockQty === 0 ? (
                          <Badge variant="danger">Out</Badge>
                        ) : p.stockQty < 5 ? (
                          <TriangleAlert className="h-4 w-4 text-amber-500" aria-label="Low stock" />
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="icon" type="button" onClick={() => openEdit(p)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" type="button" onClick={() => void remove(p)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit product" : "Add product"}</DialogTitle>
          </DialogHeader>
          <div className="grid max-h-[70vh] gap-3 overflow-y-auto sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Barcode</Label>
              <Input
                value={form.barcode}
                onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Price</Label>
              <Input
                type="number"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Stock qty</Label>
              <Input
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
              />
            </div>
            {editing ? (
              <div className="space-y-2 sm:col-span-2">
                <Label>Catalog status</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as ProductStatus }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                    <SelectItem value="ARCHIVED">ARCHIVED</SelectItem>
                    <SelectItem value="DISCONTINUED">DISCONTINUED</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="space-y-2 sm:col-span-2">
              <Label>Description</Label>
              <Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Image URL</Label>
              <Input value={form.imageUrl} onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void save()}>
              {editing ? "Save changes" : "Create product"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
