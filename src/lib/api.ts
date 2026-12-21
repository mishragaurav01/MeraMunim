import type { ExpenseCategory, ExpenseRecord, PaymentMethod, SaleRecord, ShopSettings } from '../db/schema';

interface RemoteSaleRow {
  id: string;
  shop_code: string;
  business_date: string;
  amount: number;
  payment_method: PaymentMethod;
  note?: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

interface RemoteExpenseRow {
  id: string;
  shop_code: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  payment_method: PaymentMethod;
  expense_date: string;
  description?: string | null;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

export function mapRemoteSale(row: RemoteSaleRow): SaleRecord {
  return {
    id: row.id,
    shopCode: row.shop_code,
    businessDate: row.business_date,
    amount: Number(row.amount),
    paymentMethod: row.payment_method,
    note: row.note ?? undefined,
    isDeleted: Boolean(row.is_deleted),
    syncStatus: 'synced',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapRemoteExpense(row: RemoteExpenseRow): ExpenseRecord {
  return {
    id: row.id,
    shopCode: row.shop_code,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    paymentMethod: row.payment_method,
    expenseDate: row.expense_date,
    description: row.description ?? undefined,
    isDeleted: Boolean(row.is_deleted),
    syncStatus: 'synced',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export const apiClient = {
  async createShop(shop: ShopSettings): Promise<void> {
    await postJson('/api/shop/create', {
      id: shop.id,
      shopCode: shop.shopCode,
      pinHash: shop.pinHash,
      shopName: shop.shopName,
      ownerName: shop.ownerName,
    });
  },

  async verifyAndRestore(shopCode: string, pinHash: string) {
    const data = await postJson<{
      shop: {
        id: string;
        shopCode: string;
        shopName: string;
        ownerName?: string;
        currency: 'INR';
        createdAt: string;
        updatedAt: string;
      };
      sales: RemoteSaleRow[];
      expenses: RemoteExpenseRow[];
      serverTime: string;
    }>('/api/shop/verify', { shopCode, pinHash });

    return {
      shop: data.shop,
      sales: data.sales.map(mapRemoteSale),
      expenses: data.expenses.map(mapRemoteExpense),
      serverTime: data.serverTime,
    };
  },

  async sync(payload: {
    shopCode: string;
    pinHash: string;
    lastSyncedAt?: string;
    shopDetails?: { shopName: string; ownerName?: string; updatedAt: string };
    sales: SaleRecord[];
    expenses: ExpenseRecord[];
  }) {
    const data = await postJson<{
      syncedSaleIds: string[];
      syncedExpenseIds: string[];
      remoteSales: RemoteSaleRow[];
      remoteExpenses: RemoteExpenseRow[];
      serverTime: string;
    }>('/api/sync', payload);

    return {
      syncedSaleIds: data.syncedSaleIds,
      syncedExpenseIds: data.syncedExpenseIds,
      remoteSales: data.remoteSales.map(mapRemoteSale),
      remoteExpenses: data.remoteExpenses.map(mapRemoteExpense),
      serverTime: data.serverTime,
    };
  },
};
