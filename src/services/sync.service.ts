import { db } from '../db/database';
import { expenseRepo } from '../db/repositories/expense.repo';
import { salesRepo } from '../db/repositories/sales.repo';
import { shopRepo } from '../db/repositories/shop.repo';
import { udhaarRepo } from '../db/repositories/udhaar.repo';
import type { ShopSettings } from '../db/schema';
import { apiClient } from '../lib/api';

export const syncService = {
  async getPendingCount(shopCode: string): Promise<number> {
    const [pendingSales, pendingExpenses, pendingCustomers, pendingUdhaar] = await Promise.all([
      db.sales.where('shopCode').equals(shopCode).filter((r) => r.syncStatus === 'pending').count(),
      db.expenses.where('shopCode').equals(shopCode).filter((r) => r.syncStatus === 'pending').count(),
      db.customers.where('shopCode').equals(shopCode).filter((r) => r.syncStatus === 'pending').count(),
      db.udhaarEntries
        .where('shopCode')
        .equals(shopCode)
        .filter((r) => r.syncStatus === 'pending')
        .count(),
    ]);
    return pendingSales + pendingExpenses + pendingCustomers + pendingUdhaar;
  },

  async syncShop(shop: ShopSettings): Promise<{ syncedCount: number; serverTime: string }> {
    const [pendingSales, pendingExpenses, pendingCustomers, pendingUdhaar] = await Promise.all([
      salesRepo.getPending(shop.shopCode),
      expenseRepo.getPending(shop.shopCode),
      udhaarRepo.getPendingCustomers(shop.shopCode),
      udhaarRepo.getPendingEntries(shop.shopCode),
    ]);

    const result = await apiClient.sync({
      shopCode: shop.shopCode,
      pinHash: shop.pinHash,
      lastSyncedAt: shop.lastSyncedAt,
      shopDetails: {
        shopName: shop.shopName,
        ownerName: shop.ownerName,
        updatedAt: shop.updatedAt,
      },
      sales: pendingSales,
      expenses: pendingExpenses,
      customers: pendingCustomers,
      udhaarEntries: pendingUdhaar,
    });

    await Promise.all([
      salesRepo.markSynced(result.syncedSaleIds),
      expenseRepo.markSynced(result.syncedExpenseIds),
      udhaarRepo.markCustomersSynced(result.syncedCustomerIds),
      udhaarRepo.markEntriesSynced(result.syncedUdhaarIds),
      salesRepo.upsertFromCloud(result.remoteSales),
      expenseRepo.upsertFromCloud(result.remoteExpenses),
      udhaarRepo.upsertCustomersFromCloud(result.remoteCustomers),
      udhaarRepo.upsertEntriesFromCloud(result.remoteUdhaarEntries),
      shopRepo.updateDetails(shop.id, { lastSyncedAt: result.serverTime }),
    ]);

    return {
      syncedCount:
        result.syncedSaleIds.length +
        result.syncedExpenseIds.length +
        result.syncedCustomerIds.length +
        result.syncedUdhaarIds.length,
      serverTime: result.serverTime,
    };
  },

  async restoreShopFromCloud(shopCode: string, pinHash: string): Promise<ShopSettings> {
    const restored = await apiClient.verifyAndRestore(shopCode, pinHash);
    const shopSettings: ShopSettings = {
      id: restored.shop.id,
      shopCode: restored.shop.shopCode,
      pinHash,
      shopName: restored.shop.shopName,
      ownerName: restored.shop.ownerName,
      currency: 'INR',
      language: 'hi',
      lastSyncedAt: restored.serverTime,
      createdAt: restored.shop.createdAt,
      updatedAt: restored.shop.updatedAt,
    };

    await shopRepo.clearAll();
    await shopRepo.save(shopSettings);
    await Promise.all([
      salesRepo.upsertFromCloud(restored.sales),
      expenseRepo.upsertFromCloud(restored.expenses),
      udhaarRepo.upsertCustomersFromCloud(restored.customers),
      udhaarRepo.upsertEntriesFromCloud(restored.udhaarEntries),
    ]);

    return shopSettings;
  },
};
