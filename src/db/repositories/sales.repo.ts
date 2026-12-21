import { db } from '../database';
import type { PaymentMethod, SaleRecord } from '../schema';

export interface CreateSaleInput {
  shopCode: string;
  businessDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  note?: string;
}

export const salesRepo = {
  async listByShop(shopCode: string): Promise<SaleRecord[]> {
    const rows = await db.sales.where('shopCode').equals(shopCode).toArray();
    return rows
      .filter((r) => !r.isDeleted)
      .sort((a, b) => {
        if (a.businessDate !== b.businessDate) {
          return b.businessDate.localeCompare(a.businessDate);
        }
        return b.createdAt.localeCompare(a.createdAt);
      });
  },

  async listByDateRange(shopCode: string, startDate: string, endDate: string): Promise<SaleRecord[]> {
    const rows = await db.sales
      .where('[shopCode+businessDate]')
      .between([shopCode, startDate], [shopCode, endDate], true, true)
      .toArray();
    return rows.filter((r) => !r.isDeleted);
  },

  async create(input: CreateSaleInput): Promise<SaleRecord> {
    const now = new Date().toISOString();
    const record: SaleRecord = {
      id: crypto.randomUUID(),
      shopCode: input.shopCode,
      businessDate: input.businessDate,
      amount: Math.max(0, Math.round(input.amount)),
      paymentMethod: input.paymentMethod,
      note: input.note?.trim() || undefined,
      isDeleted: false,
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await db.sales.add(record);
    return record;
  },

  async update(
    id: string,
    updates: Partial<Pick<SaleRecord, 'businessDate' | 'amount' | 'paymentMethod' | 'note'>>,
  ): Promise<void> {
    await db.sales.update(id, {
      ...updates,
      amount: updates.amount !== undefined ? Math.max(0, Math.round(updates.amount)) : undefined,
      note: updates.note !== undefined ? updates.note.trim() || undefined : undefined,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async softDelete(id: string): Promise<void> {
    await db.sales.update(id, {
      isDeleted: true,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async getPending(shopCode: string): Promise<SaleRecord[]> {
    return db.sales
      .where('shopCode')
      .equals(shopCode)
      .filter((r) => r.syncStatus === 'pending')
      .toArray();
  },

  async markSynced(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.sales.where('id').anyOf(ids).modify({ syncStatus: 'synced' });
  },

  async upsertFromCloud(records: SaleRecord[]): Promise<void> {
    if (records.length === 0) return;
    await db.transaction('rw', db.sales, async () => {
      for (const remote of records) {
        const local = await db.sales.get(remote.id);
        if (!local || remote.updatedAt >= local.updatedAt) {
          await db.sales.put({ ...remote, syncStatus: 'synced' });
        }
      }
    });
  },
};
