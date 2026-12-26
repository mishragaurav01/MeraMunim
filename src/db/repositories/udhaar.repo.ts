import { db } from '../database';
import type { CustomerRecord, UdhaarEntryRecord, UdhaarEntryType } from '../schema';

export interface CreateCustomerInput {
  shopCode: string;
  name: string;
  phone?: string;
}

export interface CreateUdhaarEntryInput {
  shopCode: string;
  customerId: string;
  type: UdhaarEntryType;
  amount: number;
  entryDate: string;
  note?: string;
}

export const udhaarRepo = {
  async listCustomers(shopCode: string): Promise<CustomerRecord[]> {
    const rows = await db.customers.where('shopCode').equals(shopCode).toArray();
    return rows.filter((r) => !r.isDeleted).sort((a, b) => a.name.localeCompare(b.name));
  },

  async getCustomer(id: string): Promise<CustomerRecord | undefined> {
    const row = await db.customers.get(id);
    return row && !row.isDeleted ? row : undefined;
  },

  async createCustomer(input: CreateCustomerInput): Promise<CustomerRecord> {
    const now = new Date().toISOString();
    const record: CustomerRecord = {
      id: crypto.randomUUID(),
      shopCode: input.shopCode,
      name: input.name.trim(),
      phone: input.phone?.replace(/\s+/g, '').trim() || undefined,
      isDeleted: false,
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await db.customers.add(record);
    return record;
  },

  async updateCustomer(
    id: string,
    updates: Partial<Pick<CustomerRecord, 'name' | 'phone'>>,
  ): Promise<void> {
    await db.customers.update(id, {
      ...updates,
      name: updates.name !== undefined ? updates.name.trim() : undefined,
      phone: updates.phone !== undefined ? updates.phone.replace(/\s+/g, '').trim() || undefined : undefined,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async softDeleteCustomer(shopCode: string, customerId: string): Promise<void> {
    const now = new Date().toISOString();
    await db.transaction('rw', db.customers, db.udhaarEntries, async () => {
      await db.customers.update(customerId, {
        isDeleted: true,
        syncStatus: 'pending',
        updatedAt: now,
      });
      await db.udhaarEntries
        .where('[shopCode+customerId]')
        .equals([shopCode, customerId])
        .modify({
          isDeleted: true,
          syncStatus: 'pending',
          updatedAt: now,
        });
    });
  },

  async listEntriesByShop(shopCode: string): Promise<UdhaarEntryRecord[]> {
    const rows = await db.udhaarEntries.where('shopCode').equals(shopCode).toArray();
    return rows
      .filter((r) => !r.isDeleted)
      .sort((a, b) => {
        if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
        return b.createdAt.localeCompare(a.createdAt);
      });
  },

  async listEntriesByCustomer(shopCode: string, customerId: string): Promise<UdhaarEntryRecord[]> {
    const rows = await db.udhaarEntries
      .where('[shopCode+customerId]')
      .equals([shopCode, customerId])
      .toArray();
    return rows
      .filter((r) => !r.isDeleted)
      .sort((a, b) => {
        if (a.entryDate !== b.entryDate) return b.entryDate.localeCompare(a.entryDate);
        return b.createdAt.localeCompare(a.createdAt);
      });
  },

  async createEntry(input: CreateUdhaarEntryInput): Promise<UdhaarEntryRecord> {
    const now = new Date().toISOString();
    const record: UdhaarEntryRecord = {
      id: crypto.randomUUID(),
      shopCode: input.shopCode,
      customerId: input.customerId,
      type: input.type,
      amount: Math.max(0, Math.round(input.amount)),
      entryDate: input.entryDate,
      note: input.note?.trim() || undefined,
      isDeleted: false,
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await db.udhaarEntries.add(record);
    return record;
  },

  async updateEntry(
    id: string,
    updates: Partial<Pick<UdhaarEntryRecord, 'type' | 'amount' | 'entryDate' | 'note'>>,
  ): Promise<void> {
    await db.udhaarEntries.update(id, {
      ...updates,
      amount: updates.amount !== undefined ? Math.max(0, Math.round(updates.amount)) : undefined,
      note: updates.note !== undefined ? updates.note.trim() || undefined : undefined,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async softDeleteEntry(id: string): Promise<void> {
    await db.udhaarEntries.update(id, {
      isDeleted: true,
      syncStatus: 'pending',
      updatedAt: new Date().toISOString(),
    });
  },

  async getPendingCustomers(shopCode: string): Promise<CustomerRecord[]> {
    return db.customers
      .where('shopCode')
      .equals(shopCode)
      .filter((r) => r.syncStatus === 'pending')
      .toArray();
  },

  async getPendingEntries(shopCode: string): Promise<UdhaarEntryRecord[]> {
    return db.udhaarEntries
      .where('shopCode')
      .equals(shopCode)
      .filter((r) => r.syncStatus === 'pending')
      .toArray();
  },

  async markCustomersSynced(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.customers.where('id').anyOf(ids).modify({ syncStatus: 'synced' });
  },

  async markEntriesSynced(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    await db.udhaarEntries.where('id').anyOf(ids).modify({ syncStatus: 'synced' });
  },

  async upsertCustomersFromCloud(records: CustomerRecord[]): Promise<void> {
    if (records.length === 0) return;
    await db.transaction('rw', db.customers, async () => {
      for (const remote of records) {
        const local = await db.customers.get(remote.id);
        if (!local || remote.updatedAt >= local.updatedAt) {
          await db.customers.put({ ...remote, syncStatus: 'synced' });
        }
      }
    });
  },

  async upsertEntriesFromCloud(records: UdhaarEntryRecord[]): Promise<void> {
    if (records.length === 0) return;
    await db.transaction('rw', db.udhaarEntries, async () => {
      for (const remote of records) {
        const local = await db.udhaarEntries.get(remote.id);
        if (!local || remote.updatedAt >= local.updatedAt) {
          await db.udhaarEntries.put({ ...remote, syncStatus: 'synced' });
        }
      }
    });
  },
};
