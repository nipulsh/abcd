import { Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { useShop } from "@/lib/shop-context";
import { ApiError, getScanPayApiBase } from "@/lib/scanpay-api";

export function StoreSwitcher() {
  const { stores, selectedStoreId, setSelectedStoreId, refreshStores, createNewStore, loading } = useShop();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  async function onCreate() {
    const n = name.trim();
    if (!n) {
      toast.error("Store name is required");
      return;
    }
    try {
      await createNewStore(n);
      setName("");
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Could not create store");
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="hidden text-xs text-zinc-600 sm:inline dark:text-zinc-300" title="VITE_SCANPAY_API_BASE">
        API: {getScanPayApiBase()}
      </span>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-9 w-9 shrink-0"
        disabled={loading}
        onClick={() => void refreshStores()}
        title="Refresh stores"
      >
        <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
      </Button>
      <Select
        value={selectedStoreId ?? "__none__"}
        onValueChange={(v) => setSelectedStoreId(v === "__none__" ? null : v)}
        disabled={loading || stores.length === 0}
      >
        <SelectTrigger className="h-9 w-[min(100vw-8rem,220px)] sm:w-56">
          <SelectValue placeholder={stores.length ? "Select store" : "No stores"} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="__none__">None</SelectItem>
          {stores.map((s) => (
            <SelectItem key={s.id} value={s.id}>
              {s.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="button" variant="secondary" size="sm" className="gap-1" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />
        New store
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create store</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="new-store-name">Name</Label>
            <Input
              id="new-store-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My first store"
              maxLength={512}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void onCreate()}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
