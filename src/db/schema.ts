export type PaymentMethod = 'Cash' | 'UPI' | 'Other';

export type ExpenseCategory =
  | 'Rent'
  | 'Salary'
  | 'Electricity'
  | 'Transportation'
  | 'Packaging'
  | 'Maintenance'
  | 'Other';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Rent',
  'Salary',
  'Electricity',
  'Transportation',
  'Packaging',
  'Maintenance',
  'Other',
];

export const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'UPI', 'Other'];

export type SyncStatus = 'pending' | 'synced';

export interface ShopSettings {
  id: string;
  shopCode: string;
  pinHash: string;
  shopName: string;
  ownerName?: string;
  currency: 'INR';
  lastSyncedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaleRecord {
  id: string;
  shopCode: string;
  businessDate: string; // YYYY-MM-DD in local time
  amount: number; // Whole rupees >= 0
  paymentMethod: PaymentMethod;
  note?: string;
  isDeleted: boolean;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  shopCode: string;
  title: string;
  amount: number; // Whole rupees >= 0
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  expenseDate: string; // YYYY-MM-DD in local time
  description?: string;
  isDeleted: boolean;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}
