import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { ApiError, createStore, listStores, type StoreRecord } from "@/lib/scanpay-api";
import { useAuth } from "@/lib/auth";

const LS_KEY = "scanpay_selected_store_id";

type ShopContextValue = {
  stores: StoreRecord[];
  selectedStoreId: string | null;
  selectedStore: StoreRecord | null;
  setSelectedStoreId: (id: string | null) => void;
  refreshStores: () => Promise<void>;
  createNewStore: (name: string) => Promise<void>;
  loading: boolean;
  error: string | null;
};

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [selectedStoreId, setSelectedStoreIdState] = useState<string | null>(() =>
    localStorage.getItem(LS_KEY),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { stores: next } = await listStores();
      setStores(next);
      const saved = localStorage.getItem(LS_KEY);
      if (next.length === 0) {
        setSelectedStoreIdState(null);
        localStorage.removeItem(LS_KEY);
      } else if (saved && next.some((s) => s.id === saved)) {
        setSelectedStoreIdState(saved);
      } else if (!saved && next.length === 1) {
        setSelectedStoreIdState(next[0].id);
        localStorage.setItem(LS_KEY, next[0].id);
      } else if (saved && !next.some((s) => s.id === saved)) {
        setSelectedStoreIdState(null);
        localStorage.removeItem(LS_KEY);
      }
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Could not load stores";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setStores([]);
      setSelectedStoreIdState(null);
      localStorage.removeItem(LS_KEY);
      setError(null);
      setLoading(false);
      return;
    }
    void refreshStores();
  }, [authLoading, user, refreshStores]);

  const setSelectedStoreId = useCallback((id: string | null) => {
    setSelectedStoreIdState(id);
    if (id) localStorage.setItem(LS_KEY, id);
    else localStorage.removeItem(LS_KEY);
  }, []);

  const createNewStore = useCallback(
    async (name: string) => {
      const { store } = await createStore(name);
      await refreshStores();
      setSelectedStoreId(store.id);
      toast.success("Store created");
    },
    [refreshStores, setSelectedStoreId],
  );

  const selectedStore = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) ?? null,
    [stores, selectedStoreId],
  );

  const value = useMemo(
    () => ({
      stores,
      selectedStoreId,
      selectedStore,
      setSelectedStoreId,
      refreshStores,
      createNewStore,
      loading,
      error,
    }),
    [
      stores,
      selectedStoreId,
      selectedStore,
      setSelectedStoreId,
      refreshStores,
      createNewStore,
      loading,
      error,
    ],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used within ShopProvider");
  return ctx;
}
