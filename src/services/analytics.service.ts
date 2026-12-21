import type { ExpenseCategory, ExpenseRecord, PaymentMethod, SaleRecord } from '../db/schema';
import { formatShortDate, parseLocalDate, toLocalDateString } from '../utils/date';

export interface PaymentBreakdown {
  upi: number;
  cash: number;
  other: number;
  upiPct: number;
  cashPct: number;
  otherPct: number;
}

export interface CategoryTotal {
  category: ExpenseCategory;
  amount: number;
}

export interface PeriodSummary {
  totalSales: number;
  totalExpenses: number;
  difference: number;
  paymentBreakdown: PaymentBreakdown;
  expenseCategories: CategoryTotal[];
}

export function computePaymentBreakdown(sales: SaleRecord[]): PaymentBreakdown {
  let upi = 0;
  let cash = 0;
  let other = 0;
  for (const s of sales) {
    if (s.paymentMethod === 'UPI') upi += s.amount;
    else if (s.paymentMethod === 'Cash') cash += s.amount;
    else other += s.amount;
  }
  const total = upi + cash + other;
  if (total === 0) {
    return { upi: 0, cash: 0, other: 0, upiPct: 0, cashPct: 0, otherPct: 0 };
  }
  const upiPct = Math.round((upi / total) * 100);
  const cashPct = Math.round((cash / total) * 100);
  const otherPct = Math.max(0, 100 - upiPct - cashPct);
  return { upi, cash, other, upiPct, cashPct, otherPct };
}

export function computeExpenseCategories(expenses: ExpenseRecord[]): CategoryTotal[] {
  const map = new Map<ExpenseCategory, number>();
  for (const e of expenses) {
    map.set(e.category, (map.get(e.category) ?? 0) + e.amount);
  }
  return Array.from(map.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function summarizePeriod(sales: SaleRecord[], expenses: ExpenseRecord[]): PeriodSummary {
  const totalSales = sales.reduce((sum, s) => sum + s.amount, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  return {
    totalSales,
    totalExpenses,
    difference: totalSales - totalExpenses,
    paymentBreakdown: computePaymentBreakdown(sales),
    expenseCategories: computeExpenseCategories(expenses),
  };
}

export interface DayBucket {
  dateStr: string;
  dayShort: string;
  label: string;
  sales: number;
  expenses: number;
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function computeWeeklyBuckets(
  endDateStr: string,
  allSales: SaleRecord[],
  allExpenses: ExpenseRecord[],
): { startDateStr: string; endDateStr: string; days: DayBucket[]; summary: PeriodSummary } {
  const end = parseLocalDate(endDateStr);
  const days: DayBucket[] = [];
  const start = new Date(end);
  start.setDate(end.getDate() - 6);
  const startDateStr = toLocalDateString(start);

  const salesInRange = allSales.filter(
    (s) => s.businessDate >= startDateStr && s.businessDate <= endDateStr,
  );
  const expensesInRange = allExpenses.filter(
    (e) => e.expenseDate >= startDateStr && e.expenseDate <= endDateStr,
  );

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const dateStr = toLocalDateString(d);
    const daySales = salesInRange
      .filter((s) => s.businessDate === dateStr)
      .reduce((sum, s) => sum + s.amount, 0);
    const dayExpenses = expensesInRange
      .filter((e) => e.expenseDate === dateStr)
      .reduce((sum, e) => sum + e.amount, 0);
    const shortMonth = formatShortDate(dateStr).slice(0, 6);
    days.push({
      dateStr,
      dayShort: SHORT_DAYS[d.getDay()],
      label: `${SHORT_DAYS[d.getDay()]}, ${shortMonth}`,
      sales: daySales,
      expenses: dayExpenses,
    });
  }

  return {
    startDateStr,
    endDateStr,
    days,
    summary: summarizePeriod(salesInRange, expensesInRange),
  };
}

export interface MonthlyReportData {
  monthLabel: string;
  currentRangeLabel: string;
  previousRangeLabel: string;
  summary: PeriodSummary;
  prevMtdSales: number;
  prevMtdExpenses: number;
  salesDeltaPct: number | null;
}

const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function computeMonthlyReport(
  year: number,
  monthIndex: number, // 0-11
  todayStr: string,
  allSales: SaleRecord[],
  allExpenses: ExpenseRecord[],
): MonthlyReportData {
  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const todayDate = parseLocalDate(todayStr);
  const isCurrentMonth =
    todayDate.getFullYear() === year && todayDate.getMonth() === monthIndex;

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const elapsedDays = isCurrentMonth ? todayDate.getDate() : daysInMonth;

  const startStr = `${monthPrefix}-01`;
  const endStr = `${monthPrefix}-${String(elapsedDays).padStart(2, '0')}`;

  const curSales = allSales.filter((s) => s.businessDate >= startStr && s.businessDate <= endStr);
  const curExpenses = allExpenses.filter(
    (e) => e.expenseDate >= startStr && e.expenseDate <= endStr,
  );

  // Previous month equivalent elapsed period (MTD)
  const prevDate = new Date(year, monthIndex - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonthIdx = prevDate.getMonth();
  const prevDaysInMonth = new Date(prevYear, prevMonthIdx + 1, 0).getDate();
  const prevElapsed = Math.min(elapsedDays, prevDaysInMonth);
  const prevPrefix = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, '0')}`;
  const prevStartStr = `${prevPrefix}-01`;
  const prevEndStr = `${prevPrefix}-${String(prevElapsed).padStart(2, '0')}`;

  const prevSales = allSales
    .filter((s) => s.businessDate >= prevStartStr && s.businessDate <= prevEndStr)
    .reduce((sum, s) => sum + s.amount, 0);
  const prevExpenses = allExpenses
    .filter((e) => e.expenseDate >= prevStartStr && e.expenseDate <= prevEndStr)
    .reduce((sum, e) => sum + e.amount, 0);

  const summary = summarizePeriod(curSales, curExpenses);
  const salesDeltaPct =
    prevSales > 0 ? Math.round(((summary.totalSales - prevSales) / prevSales) * 100) : null;

  return {
    monthLabel: `${FULL_MONTHS[monthIndex]} ${year}`,
    currentRangeLabel: `${formatShortDate(startStr).slice(0, 6)} – ${formatShortDate(endStr).slice(0, 6)}`,
    previousRangeLabel: `${formatShortDate(prevStartStr).slice(0, 6)} – ${formatShortDate(prevEndStr).slice(0, 6)}`,
    summary,
    prevMtdSales: prevSales,
    prevMtdExpenses: prevExpenses,
    salesDeltaPct,
  };
}

export type ActivityItem = {
  id: string;
  kind: 'sale' | 'expense';
  title: string;
  subtitle: string;
  amount: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
};
