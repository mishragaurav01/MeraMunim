import { db } from '../db/database';
import type {
  CustomerRecord,
  ExpenseRecord,
  SaleRecord,
  ShopSettings,
  UdhaarEntryRecord,
} from '../db/schema';

export interface ShopLensBackup {
  app: 'MeraMunim' | 'ShopLens';
  schemaVersion: 1;
  exportedAt: string;
  shop: ShopSettings;
  sales: SaleRecord[];
  expenses: ExpenseRecord[];
  customers?: CustomerRecord[];
  udhaarEntries?: UdhaarEntryRecord[];
}

export async function createBackupPayload(shop: ShopSettings): Promise<ShopLensBackup> {
  const [sales, expenses, customers, udhaarEntries] = await Promise.all([
    db.sales.where('shopCode').equals(shop.shopCode).toArray(),
    db.expenses.where('shopCode').equals(shop.shopCode).toArray(),
    db.customers.where('shopCode').equals(shop.shopCode).toArray(),
    db.udhaarEntries.where('shopCode').equals(shop.shopCode).toArray(),
  ]);

  return {
    app: 'MeraMunim',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    shop,
    sales,
    expenses,
    customers,
    udhaarEntries,
  };
}

export function downloadBackupFile(backup: ShopLensBackup): string {
  const datePart = backup.exportedAt.slice(0, 10);
  const filename = `meramunim-backup-${backup.shop.shopCode}-${datePart}.json`;
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}

export async function shareBackupFile(backup: ShopLensBackup): Promise<boolean> {
  if (!navigator.share) return false;
  const datePart = backup.exportedAt.slice(0, 10);
  const filename = `meramunim-backup-${backup.shop.shopCode}-${datePart}.json`;
  const file = new File([JSON.stringify(backup, null, 2)], filename, {
    type: 'application/json',
  });
  if (navigator.canShare && !navigator.canShare({ files: [file] })) {
    return false;
  }
  await navigator.share({
    title: `MeraMunim Backup (${backup.shop.shopName})`,
    text: `MeraMunim backup for ${backup.shop.shopName} (${datePart})`,
    files: [file],
  });
  return true;
}

export function parseAndValidateBackup(rawJson: string): ShopLensBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('This file is not a valid JSON backup.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup structure.');
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== 'MeraMunim' && obj.app !== 'ShopLens') {
    throw new Error('This file does not appear to be a MeraMunim backup.');
  }
  if (obj.schemaVersion !== 1) {
    throw new Error(`Unsupported backup version (${String(obj.schemaVersion)}).`);
  }
  if (!obj.shop || typeof obj.shop !== 'object') {
    throw new Error('Backup is missing shop details.');
  }

  const shop = obj.shop as Record<string, unknown>;
  if (!shop.id || !shop.shopCode || !shop.shopName || !shop.pinHash) {
    throw new Error('Backup shop details are incomplete.');
  }

  if (!Array.isArray(obj.sales) || !Array.isArray(obj.expenses)) {
    throw new Error('Backup is missing sales or expenses lists.');
  }

  for (const s of obj.sales as Record<string, unknown>[]) {
    if (
      typeof s.id !== 'string' ||
      typeof s.businessDate !== 'string' ||
      typeof s.amount !== 'number' ||
      !Number.isInteger(s.amount) ||
      s.amount < 0
    ) {
      throw new Error('Backup contains invalid sale records.');
    }
  }

  for (const e of obj.expenses as Record<string, unknown>[]) {
    if (
      typeof e.id !== 'string' ||
      typeof e.title !== 'string' ||
      typeof e.expenseDate !== 'string' ||
      typeof e.amount !== 'number' ||
      !Number.isInteger(e.amount) ||
      e.amount < 0
    ) {
      throw new Error('Backup contains invalid expense records.');
    }
  }

  return obj as unknown as ShopLensBackup;
}

export async function applyBackupRestore(backup: ShopLensBackup): Promise<void> {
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

      await db.shopSettings.put(backup.shop);
      if (backup.sales.length > 0) {
        await db.sales.bulkPut(
          backup.sales.map((s) => ({ ...s, syncStatus: 'pending' as const })),
        );
      }
      if (backup.expenses.length > 0) {
        await db.expenses.bulkPut(
          backup.expenses.map((e) => ({ ...e, syncStatus: 'pending' as const })),
        );
      }
      if (backup.customers && backup.customers.length > 0) {
        await db.customers.bulkPut(
          backup.customers.map((c) => ({ ...c, syncStatus: 'pending' as const })),
        );
      }
      if (backup.udhaarEntries && backup.udhaarEntries.length > 0) {
        await db.udhaarEntries.bulkPut(
          backup.udhaarEntries.map((u) => ({ ...u, syncStatus: 'pending' as const })),
        );
      }
    },
  );
}
