import Dexie, { type EntityTable } from 'dexie';
import type { ExpenseRecord, SaleRecord, ShopSettings } from './schema';

class ShopLensDB extends Dexie {
  shopSettings!: EntityTable<ShopSettings, 'id'>;
  sales!: EntityTable<SaleRecord, 'id'>;
  expenses!: EntityTable<ExpenseRecord, 'id'>;

  constructor() {
    super('ShopLensDB');
    this.version(1).stores({
      shopSettings: 'id, &shopCode',
      sales: 'id, shopCode, businessDate, syncStatus, updatedAt, [shopCode+businessDate]',
      expenses: 'id, shopCode, expenseDate, category, syncStatus, updatedAt, [shopCode+expenseDate]',
    });
  }
}

export const db = new ShopLensDB();
