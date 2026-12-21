import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import type { ShopSettings } from '../../db/schema';
import { syncService } from '../../services/sync.service';
import { ToastContainer, type ToastMessage } from '../../components/shared/Toast';

export type SyncVisualState = 'synced' | 'offline' | 'pending' | 'syncing' | 'error';

interface AppContextValue {
  shop: ShopSettings | null | undefined; // undefined = loading, null = not onboarded
  isOnline: boolean;
  syncState: SyncVisualState;
  pendingCount: number;
  triggerSync: () => Promise<void>;
  showToast: (text: string, type?: ToastMessage['type']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const shopRow = useLiveQuery(async () => {
    const rows = await db.shopSettings.toArray();
    return rows[0] ?? null;
  }, []);

  const pendingCount =
    useLiveQuery(async () => {
      if (!shopRow) return 0;
      return syncService.getPendingCount(shopRow.shopCode);
    }, [shopRow?.shopCode]) ?? 0;

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasSyncError, setHasSyncError] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Request persistent storage on Android Chrome so IndexedDB isn't evicted silently
  useEffect(() => {
    if (navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (!shopRow || !navigator.onLine || isSyncing) return;
    setIsSyncing(true);
    setHasSyncError(false);
    try {
      await syncService.syncShop(shopRow);
    } catch {
      setHasSyncError(true);
    } finally {
      setIsSyncing(false);
    }
  }, [shopRow, isSyncing]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void triggerSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast("You're offline. Your information is saved on this phone.", 'info');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [triggerSync, showToast]);

  const syncState: SyncVisualState = !isOnline
    ? 'offline'
    : isSyncing
      ? 'syncing'
      : hasSyncError
        ? 'error'
        : pendingCount > 0
          ? 'pending'
          : 'synced';

  return (
    <AppContext.Provider
      value={{
        shop: shopRow,
        isOnline,
        syncState,
        pendingCount,
        triggerSync,
        showToast,
      }}
    >
      <ToastContainer toasts={toasts} />
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
