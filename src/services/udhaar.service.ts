import type { AppLanguage, CustomerRecord, UdhaarEntryRecord } from '../db/schema';
import { formatINR } from '../utils/format';

export interface CustomerWithBalance {
  customer: CustomerRecord;
  totalGave: number;
  totalGot: number;
  balance: number; // positive = customer owes shop, negative = advance
  lastActivityAt: string;
}

export function computeUdhaarSummary(
  customers: CustomerRecord[],
  entries: UdhaarEntryRecord[],
): { totalDue: number; dueCustomerCount: number; list: CustomerWithBalance[] } {
  const byCustomer = new Map<
    string,
    { totalGave: number; totalGot: number; lastActivityAt: string }
  >();

  for (const e of entries) {
    const cur = byCustomer.get(e.customerId) ?? {
      totalGave: 0,
      totalGot: 0,
      lastActivityAt: e.createdAt,
    };
    if (e.type === 'gave') cur.totalGave += e.amount;
    else cur.totalGot += e.amount;
    if (e.createdAt > cur.lastActivityAt) cur.lastActivityAt = e.createdAt;
    byCustomer.set(e.customerId, cur);
  }

  let totalDue = 0;
  let dueCustomerCount = 0;

  const list: CustomerWithBalance[] = customers.map((customer) => {
    const stats = byCustomer.get(customer.id);
    const totalGave = stats?.totalGave ?? 0;
    const totalGot = stats?.totalGot ?? 0;
    const balance = totalGave - totalGot;
    if (balance > 0) {
      totalDue += balance;
      dueCustomerCount += 1;
    }
    return {
      customer,
      totalGave,
      totalGot,
      balance,
      lastActivityAt: stats?.lastActivityAt ?? customer.createdAt,
    };
  });

  // Sort: highest due first, then most recently active
  list.sort((a, b) => {
    if (a.balance > 0 && b.balance <= 0) return -1;
    if (a.balance <= 0 && b.balance > 0) return 1;
    if (a.balance !== b.balance) return b.balance - a.balance;
    return b.lastActivityAt.localeCompare(a.lastActivityAt);
  });

  return { totalDue, dueCustomerCount, list };
}

export function buildWhatsAppReminderUrl(
  shopName: string,
  customerName: string,
  dueAmount: number,
  phone: string | undefined,
  lang: AppLanguage,
): string {
  const formatted = formatINR(dueAmount);
  const text =
    lang === 'hi'
      ? `नमस्ते ${customerName} जी,\n${shopName} पर आपका ${formatted} उधार बाकी है। कृपया सुविधा अनुसार जमा करा दें। धन्यवाद!`
      : `Namaste ${customerName},\nYour pending balance at ${shopName} is ${formatted}. Please clear it at your convenience. Thank you!`;

  const digits = phone?.replace(/\D/g, '') ?? '';
  const target =
    digits.length === 10
      ? `91${digits}`
      : digits.length === 12 && digits.startsWith('91')
        ? digits
        : '';

  return target
    ? `https://wa.me/${target}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}
