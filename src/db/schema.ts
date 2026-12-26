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

export type AppLanguage = 'hi' | 'en';

export interface ShopSettings {
  id: string;
  shopCode: string;
  pinHash: string;
  shopName: string;
  ownerName?: string;
  currency: 'INR';
  language?: AppLanguage;
  lastSyncedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerRecord {
  id: string;
  shopCode: string;
  name: string;
  phone?: string;
  isDeleted: boolean;
  syncStatus: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export type UdhaarEntryType = 'gave' | 'got';

export interface UdhaarEntryRecord {
  id: string;
  shopCode: string;
  customerId: string;
  type: UdhaarEntryType; // 'gave' = उधार दिया (due increases), 'got' = पैसा मिला (due decreases)
  amount: number; // Whole rupees >= 0
  entryDate: string; // YYYY-MM-DD in local time
  note?: string;
  isDeleted: boolean;
  syncStatus: SyncStatus;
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
