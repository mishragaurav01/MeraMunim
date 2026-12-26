import Dexie, { type EntityTable } from 'dexie';
import type {
  CustomerRecord,
  ExpenseRecord,
  SaleRecord,
  ShopSettings,
  UdhaarEntryRecord,
} from './schema';

class ShopLensDB extends Dexie {
  shopSettings!: EntityTable<ShopSettings, 'id'>;
  sales!: EntityTable<SaleRecord, 'id'>;
  expenses!: EntityTable<ExpenseRecord, 'id'>;
  customers!: EntityTable<CustomerRecord, 'id'>;
  udhaarEntries!: EntityTable<UdhaarEntryRecord, 'id'>;

  constructor() {
    super('ShopLensDB');
    this.version(1).stores({
      shopSettings: 'id, &shopCode',
      sales: 'id, shopCode, businessDate, syncStatus, updatedAt, [shopCode+businessDate]',
      expenses: 'id, shopCode, expenseDate, category, syncStatus, updatedAt, [shopCode+expenseDate]',
    });
    this.version(2).stores({
      shopSettings: 'id, &shopCode',
      sales: 'id, shopCode, businessDate, syncStatus, updatedAt, [shopCode+businessDate]',
      expenses: 'id, shopCode, expenseDate, category, syncStatus, updatedAt, [shopCode+expenseDate]',
      customers: 'id, shopCode, name, syncStatus, updatedAt',
      udhaarEntries:
        'id, shopCode, customerId, entryDate, syncStatus, updatedAt, [shopCode+customerId]',
    });

    // Prevent IndexedDB version upgrades from deadlocking if another tab/SW holds an older version open
    this.on('versionchange', () => {
      this.close();
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    });
  }
}

export const db = new ShopLensDB();
