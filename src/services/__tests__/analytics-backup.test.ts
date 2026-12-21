import { describe, expect, it } from 'vitest';
import type { ExpenseRecord, SaleRecord } from '../../db/schema';
import {
  computeMonthlyReport,
  computeWeeklyBuckets,
  summarizePeriod,
} from '../analytics.service';
import { parseAndValidateBackup } from '../backup.service';

const makeSale = (id: string, date: string, amount: number, method: 'Cash' | 'UPI' | 'Other'): SaleRecord => ({
  id,
  shopCode: 'SL-TEST-01',
  businessDate: date,
  amount,
  paymentMethod: method,
  isDeleted: false,
  syncStatus: 'synced',
  createdAt: `${date}T10:00:00.000Z`,
  updatedAt: `${date}T10:00:00.000Z`,
});

const makeExpense = (
  id: string,
  date: string,
  amount: number,
  category: ExpenseRecord['category'],
): ExpenseRecord => ({
  id,
  shopCode: 'SL-TEST-01',
  title: 'Test Expense',
  amount,
  category,
  paymentMethod: 'Cash',
  expenseDate: date,
  isDeleted: false,
  syncStatus: 'synced',
  createdAt: `${date}T11:00:00.000Z`,
  updatedAt: `${date}T11:00:00.000Z`,
});

describe('analytics.service', () => {
  it('computes period totals, difference, and payment split', () => {
    const sales = [
      makeSale('1', '2026-12-21', 1000, 'UPI'),
      makeSale('2', '2026-12-21', 500, 'Cash'),
      makeSale('3', '2026-12-21', 500, 'Other'),
    ];
    const expenses = [makeExpense('e1', '2026-12-21', 400, 'Packaging')];

    const summary = summarizePeriod(sales, expenses);
    expect(summary.totalSales).toBe(2000);
    expect(summary.totalExpenses).toBe(400);
    expect(summary.difference).toBe(1600);
    expect(summary.paymentBreakdown).toEqual({
      upi: 1000,
      cash: 500,
      other: 500,
      upiPct: 50,
      cashPct: 25,
      otherPct: 25,
    });
  });

  it('computes 7-day weekly buckets', () => {
    const sales = [makeSale('1', '2026-12-21', 3000, 'UPI'), makeSale('2', '2026-12-15', 1000, 'Cash')];
    const expenses = [makeExpense('e1', '2026-12-20', 500, 'Electricity')];

    const weekly = computeWeeklyBuckets('2026-12-21', sales, expenses);
    expect(weekly.startDateStr).toBe('2026-12-15');
    expect(weekly.days).toHaveLength(7);
    expect(weekly.summary.totalSales).toBe(4000);
    expect(weekly.summary.totalExpenses).toBe(500);
  });

  it('computes Month-to-Date (MTD) comparison fairly', () => {
    const sales = [
      makeSale('1', '2026-12-10', 12000, 'UPI'),
      makeSale('2', '2026-11-10', 10000, 'UPI'),
      makeSale('3', '2026-11-28', 50000, 'Cash'), // Should NOT be included in Nov 1–21 MTD!
    ];
    const monthly = computeMonthlyReport(2026, 11, '2026-12-21', sales, []);
    expect(monthly.summary.totalSales).toBe(12000);
    expect(monthly.prevMtdSales).toBe(10000);
    expect(monthly.salesDeltaPct).toBe(20);
  });
});

describe('backup.service validation', () => {
  it('accepts valid ShopLens v1 backups and rejects invalid ones', () => {
    const valid = JSON.stringify({
      app: 'ShopLens',
      schemaVersion: 1,
      exportedAt: '2026-12-21T12:00:00.000Z',
      shop: {
        id: 'shop-1',
        shopCode: 'SL-7K9P-42M',
        pinHash: 'abc',
        shopName: 'Mahalaxmi Garments',
        currency: 'INR',
        createdAt: '2026-12-21T12:00:00.000Z',
        updatedAt: '2026-12-21T12:00:00.000Z',
      },
      sales: [makeSale('s1', '2026-12-21', 1500, 'UPI')],
      expenses: [makeExpense('e1', '2026-12-21', 300, 'Rent')],
    });

    const parsed = parseAndValidateBackup(valid);
    expect(parsed.shop.shopName).toBe('Mahalaxmi Garments');
    expect(parsed.sales).toHaveLength(1);

    expect(() => parseAndValidateBackup('not-json')).toThrow();
    expect(() => parseAndValidateBackup(JSON.stringify({ app: 'OtherApp' }))).toThrow();
  });
});
