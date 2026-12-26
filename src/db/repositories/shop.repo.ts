import { db } from '../database';
import type { ShopSettings } from '../schema';

export const shopRepo = {
  async getCurrent(): Promise<ShopSettings | undefined> {
    const all = await db.shopSettings.toArray();
    return all[0];
  },

  async save(shop: ShopSettings): Promise<void> {
    await db.shopSettings.put(shop);
  },

  async updateDetails(
    id: string,
    updates: Partial<Pick<ShopSettings, 'shopName' | 'ownerName' | 'language' | 'lastSyncedAt'>>,
  ): Promise<void> {
    await db.shopSettings.update(id, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  },

  async clearAll(): Promise<void> {
    await db.transaction(
      'rw',
      db.shopSettings,
      db.sales,
      db.expenses,
      db.customers,
      db.udhaarEntries,
      async () => {
        await db.shopSettings.clear();
        await db.sales.clear();
        await db.expenses.clear();
        await db.customers.clear();
        await db.udhaarEntries.clear();
      },
    );
  },
};
