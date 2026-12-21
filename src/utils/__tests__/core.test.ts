import { describe, expect, it } from 'vitest';
import { formatShortDate, parseLocalDate, toLocalDateString } from '../date';
import { formatINR, formatRupeeInput, parseRupeeInput } from '../format';

describe('format utilities', () => {
  it('formats whole rupees with Indian comma grouping', () => {
    expect(formatINR(0)).toBe('₹0');
    expect(formatINR(500)).toBe('₹500');
    expect(formatINR(1500)).toBe('₹1,500');
    expect(formatINR(125000)).toBe('₹1,25,000');
    expect(formatINR(-3200)).toBe('-₹3,200');
  });

  it('strips non-digits and formats input cleanly', () => {
    expect(formatRupeeInput('')).toBe('');
    expect(formatRupeeInput('abc')).toBe('');
    expect(formatRupeeInput('125000')).toBe('1,25,000');
    expect(formatRupeeInput('12.50')).toBe('1,250');
    expect(parseRupeeInput('₹1,25,000')).toBe(125000);
    expect(parseRupeeInput('')).toBe(0);
  });
});

describe('local date utilities', () => {
  it('formats local dates without UTC shift', () => {
    const d = new Date(2026, 11, 21, 23, 55, 0); // 21 Dec 2026, 11:55 PM local
    expect(toLocalDateString(d)).toBe('2026-12-21');
    expect(formatShortDate('2026-12-21')).toBe('21 Dec 2026');
    const parsed = parseLocalDate('2026-01-05');
    expect(parsed.getFullYear()).toBe(2026);
    expect(parsed.getMonth()).toBe(0);
    expect(parsed.getDate()).toBe(5);
  });
});
