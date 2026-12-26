import { describe, expect, it } from 'vitest';
import type { CustomerRecord, UdhaarEntryRecord } from '../../db/schema';
import { buildWhatsAppReminderUrl, computeUdhaarSummary } from '../udhaar.service';

const makeCustomer = (id: string, name: string, phone?: string): CustomerRecord => ({
  id,
  shopCode: 'SL-TEST-01',
  name,
  phone,
  isDeleted: false,
  syncStatus: 'synced',
  createdAt: '2026-12-26T10:00:00.000Z',
  updatedAt: '2026-12-26T10:00:00.000Z',
});

const makeEntry = (
  id: string,
  customerId: string,
  type: 'gave' | 'got',
  amount: number,
): UdhaarEntryRecord => ({
  id,
  shopCode: 'SL-TEST-01',
  customerId,
  type,
  amount,
  entryDate: '2026-12-26',
  isDeleted: false,
  syncStatus: 'synced',
  createdAt: '2026-12-26T10:00:00.000Z',
  updatedAt: '2026-12-26T10:00:00.000Z',
});

describe('udhaar.service', () => {
  it('computes total due and sorts highest due customers first', () => {
    const c1 = makeCustomer('c1', 'Ramesh', '9876543210');
    const c2 = makeCustomer('c2', 'Suresh');
    const c3 = makeCustomer('c3', 'Mahesh');

    const entries = [
      makeEntry('e1', 'c1', 'gave', 1500),
      makeEntry('e2', 'c1', 'got', 500), // balance 1000
      makeEntry('e3', 'c2', 'gave', 2500), // balance 2500
      makeEntry('e4', 'c3', 'gave', 800),
      makeEntry('e5', 'c3', 'got', 800), // settled 0
    ];

    const summary = computeUdhaarSummary([c1, c2, c3], entries);
    expect(summary.totalDue).toBe(3500);
    expect(summary.dueCustomerCount).toBe(2);
    expect(summary.list[0].customer.id).toBe('c2');
    expect(summary.list[0].balance).toBe(2500);
    expect(summary.list[1].customer.id).toBe('c1');
    expect(summary.list[1].balance).toBe(1000);
    expect(summary.list[2].balance).toBe(0);
  });

  it('builds a valid Hindi WhatsApp reminder link with 91 prefix', () => {
    const url = buildWhatsAppReminderUrl(
      'Mahalaxmi Garments',
      'Ramesh',
      1500,
      '9876543210',
      'hi',
    );
    expect(url.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('₹1,500');
    expect(decodeURIComponent(url)).toContain('Mahalaxmi Garments');
  });
});
