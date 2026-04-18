import { Store } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useShop } from "@/lib/shop-context";
import { ApiError, getStore, patchStore } from "@/lib/scanpay-api";

export function StorePage() {
  const { selectedStoreId, selectedStore } = useShop();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Grocery");
  const [address, setAddress] = useState("1200 Commerce Blvd, Austin, TX");
  const [hours, setHours] = useState("Mon–Sun 7am – 11pm");
  const [description, setDescription] = useState(
    "Neighborhood self-checkout with fresh produce and everyday essentials.",
  );
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedStoreId) {
      setName("");
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { store } = await getStore(selectedStoreId);
        if (!cancelled) setName(store.name);
      } catch (e) {
        if (!cancelled) {
          toast.error(e instanceof ApiError ? e.message : "Could not load store");
          setName(selectedStore?.name ?? "");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedStoreId, selectedStore?.name]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!selectedStoreId) {
      toast.error("Select a store first");
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Store name cannot be empty");
      return;
    }
    try {
      await patchStore(selectedStoreId, { name: trimmed });
      toast.success("Store profile saved");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Save failed");
    }
  }

  return (
    <AdminLayout
      title="Store settings"
      subtitle={
        selectedStoreId
          ? "Store name syncs to ScanPay; other fields are local notes only (no API yet)."
          : "Select a store in the header"
      }
    >
      {!selectedStoreId ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Choose a store to edit its ScanPay record.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-200">
              <Store className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                {loading ? "…" : name || "Store"}
              </h2>
              <p className="mt-1 text-sm text-zinc-500">{category}</p>
              <div className="mt-4 flex items-center gap-2 text-sm">
                <span className="text-amber-500">★★★★★</span>
                <span className="font-medium text-zinc-800 dark:text-zinc-200">4.6</span>
                <span className="text-zinc-500">· 1,284 reviews</span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{description}</p>
              <p className="mt-3 text-xs text-zinc-500">{address}</p>
              <p className="mt-1 text-xs text-zinc-500">{hours}</p>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Edit profile</h2>
          <form onSubmit={onSave} className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="store-name">Store name (API)</Label>
              <Input
                id="store-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!selectedStoreId || loading}
                maxLength={512}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-cat">Category (local)</Label>
              <Input id="store-cat" value={category} onChange={(e) => setCategory(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-addr">Address (local)</Label>
              <Input id="store-addr" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-hours">Hours (local)</Label>
              <Input id="store-hours" value={hours} onChange={(e) => setHours(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="store-desc">Description (local)</Label>
              <Textarea id="store-desc" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <Button type="submit" disabled={!selectedStoreId || loading}>
              Save changes
            </Button>
          </form>
        </div>
      </div>
    </AdminLayout>
  );
}
