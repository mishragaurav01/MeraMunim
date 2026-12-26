import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/database';
import { shopRepo } from '../../db/repositories/shop.repo';
import type { AppLanguage, ShopSettings } from '../../db/schema';
import { getTranslations } from '../../i18n/translations';
import { syncService } from '../../services/sync.service';
import { ToastContainer, type ToastMessage } from '../../components/shared/Toast';

export type SyncVisualState = 'synced' | 'offline' | 'pending' | 'syncing' | 'error';

const LANG_STORAGE_KEY = 'shoplens_lang';

interface AppContextValue {
  shop: ShopSettings | null | undefined;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => Promise<void>;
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

  const [fallbackLang, setFallbackLang] = useState<AppLanguage>(() => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_STORAGE_KEY) : null;
    return saved === 'en' ? 'en' : 'hi';
  });

  const language: AppLanguage = shopRow?.language ?? fallbackLang;

  const setLanguage = useCallback(
    async (lang: AppLanguage) => {
      setFallbackLang(lang);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, lang);
      } catch {
        // ignore storage errors
      }
      if (shopRow) {
        await shopRepo.updateDetails(shopRow.id, { language: lang });
      }
    },
    [shopRow],
  );

  const pendingCount =
    useLiveQuery(async () => {
      if (!shopRow) return 0;
      return syncService.getPendingCount(shopRow.shopCode);
    }, [shopRow?.shopCode]) ?? 0;

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const syncingRef = useRef(false);
  const [hasSyncError, setHasSyncError] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, type, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    if (navigator.storage?.persist) {
      navigator.storage.persist().catch(() => {});
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (!shopRow || !navigator.onLine || syncingRef.current) return;
    syncingRef.current = true;
    setIsSyncing(true);
    setHasSyncError(false);
    try {
      await syncService.syncShop(shopRow);
    } catch {
      setHasSyncError(true);
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  }, [shopRow]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void triggerSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast(getTranslations(language).offlineToast, 'info');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [triggerSync, showToast, language]);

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
        language,
        setLanguage,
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

export function useT() {
  const { language } = useApp();
  return getTranslations(language);
}
