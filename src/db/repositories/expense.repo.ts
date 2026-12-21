import { db } from '../database';
import type { ExpenseCategory, ExpenseRecord, PaymentMethod } from '../schema';

export interface CreateExpenseInput {
  shopCode: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  paymentMethod: PaymentMethod;
  expenseDate: string;
  description?: string;
}

export const expenseRepo = {
  async listByShop(shopCode: string): Promise<ExpenseRecord[]> {
    const rows = await db.expenses.where('shopCode').equals(shopCode).toArray();
    return rows
      .filter((r) => !r.isDeleted)
      .sort((a, b) => {
        if (a.expenseDate !== b.expenseDate) {
          return b.expenseDate.localeCompare(a.expenseDate);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  },

  async listByDateRange(shopCode: string, startDate: string, endDate: string): Promise<ExpenseRecord[]> {
    const rows = await db.expenses
      .where('[shopCode+expenseDate]')
      .between([shopCode, startDate], [shopCode, endDate], true, true)
      .toArray();
    return rows.filter((r) => !r.isDeleted);
  },

  async create(input: CreateExpenseInput): Promise<ExpenseRecord> {
    const now = new Date().toISOString();
    const record: ExpenseRecord = {
      id: crypto.randomUUID(),
      shopCode: input.shopCode,
      title: input.title.trim(),
      amount: Math.max(0, Math.round(input.amount)),
      category: input.category,
      paymentMethod: input.paymentMethod,
      expenseDate: input.expenseDate,
      description: input.description?.trim() || undefined,
      isDeleted: false,
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await db.expenses.add(record);
    return record;
  },

  async update(
    id: string,
    updates: Partial<
      Pick<ExpenseRecord, 'title' | 'amount' | 'category' | 'paymentMethod' | 'expenseDate' | 'description'>
    >,
  ): Promise<void> {
    await db.expenses.update(id, {
      ...updates,
      title: updates.title !== undefined ? updates.title.trim() : undefined,
      amount: updates.amount !== undefined ? Math.max(0, Math.round(updates.amount)) : undefined,
      description: updates.description !== undefined ? updates.description.trim() || undefined : undefined,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async softDelete(id: string): Promise<void> {
    await db.expenses.update(id, {
      isDeleted: true,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async getPending(shopCode: string): Promise<ExpenseRecord[]> {
    return db.expenses
      .where('shopCode')
      .equals(shopCode)
      .filter((r) => r.syncStatus === 'pending')
      .toArray();
  },

  async markSynced(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.expenses.where('id').anyOf(ids).modify({ syncStatus: 'synced' });
  },

  async upsertFromCloud(records: ExpenseRecord[]): Promise<void> {
    if (records.length === 0) return;
    await db.transaction('rw', db.expenses, async () => {
      for (const remote of records) {
        const local = await db.expenses.get(remote.id);
        if (!local || remote.updatedAt >= local.updatedAt) {
          await db.expenses.put({ ...remote, syncStatus: 'synced' });
        }
      }
    });
  },
};
