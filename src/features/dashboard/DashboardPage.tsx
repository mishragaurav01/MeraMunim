import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { expenseRepo } from '../../db/repositories/expense.repo';
import { salesRepo } from '../../db/repositories/sales.repo';
import { summarizePeriod, type ActivityItem } from '../../services/analytics.service';
import { formatShortDate, formatTimeFromISO, getTodayDate } from '../../utils/date';
import { formatINR } from '../../utils/format';
import { AddExpenseSheet } from '../expenses/AddExpenseSheet';
import { AddSaleSheet } from '../sales/AddSaleSheet';

export function DashboardPage() {
  const { shop, syncState, pendingCount, triggerSync } = useApp();
  const [isAddSaleOpen, setIsAddSaleOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);

  const today = getTodayDate();

  const allSales =
    useLiveQuery(async () => {
      if (!shop) return [];
      return salesRepo.listByShop(shop.shopCode);
    }, [shop?.shopCode]) ?? [];

  const allExpenses =
    useLiveQuery(async () => {
      if (!shop) return [];
      return expenseRepo.listByShop(shop.shopCode);
    }, [shop?.shopCode]) ?? [];

  const todaySummary = useMemo(() => {
    const todaySales = allSales.filter((s) => s.businessDate === today);
    const todayExpenses = allExpenses.filter((e) => e.expenseDate === today);
    return summarizePeriod(todaySales, todayExpenses);
  }, [allSales, allExpenses, today]);

  const recentActivity = useMemo<ActivityItem[]>(() => {
    const saleItems: ActivityItem[] = allSales.slice(0, 10).map((s) => ({
      id: `sale-${s.id}`,
      kind: 'sale',
      title: s.note || `${s.paymentMethod} Sale`,
      subtitle: `Sale · ${s.paymentMethod} · ${formatTimeFromISO(s.createdAt)}`,
      amount: s.amount,
      paymentMethod: s.paymentMethod,
      createdAt: s.createdAt,
    }));
    const expenseItems: ActivityItem[] = allExpenses.slice(0, 10).map((e) => ({
      id: `expense-${e.id}`,
      kind: 'expense',
      title: e.title,
      subtitle: `Expense · ${e.category} · ${e.paymentMethod} · ${formatTimeFromISO(e.createdAt)}`,
      amount: e.amount,
      paymentMethod: e.paymentMethod,
      createdAt: e.createdAt,
    }));
    return [...saleItems, ...expenseItems]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5);
  }, [allSales, allExpenses]);

  if (!shop) return null;

  const { totalSales, totalExpenses, difference, paymentBreakdown } = todaySummary;

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <div className="min-w-0 flex flex-col gap-xs">
          <h1 className="font-headline text-headline-md text-on-surface truncate">
            {shop.shopName}
          </h1>
          <div className="flex items-center">
            <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
          </div>
        </div>

        <Link
          to="/settings"
          aria-label="Open settings"
          className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low shrink-0"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            settings
          </span>
        </Link>
      </header>

      <main className="px-lg flex flex-col gap-xl">
        <section aria-label="Quick Actions" className="grid grid-cols-2 gap-md">
          <button
            type="button"
            onClick={() => setIsAddSaleOpen(true)}
            className="inline-flex items-center justify-center gap-xs min-h-[52px] px-md py-md rounded-md bg-sales text-on-sales font-label text-label-lg transition-colors duration-state-change hover:opacity-95"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span>Add Sale</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAddExpenseOpen(true)}
            className="inline-flex items-center justify-center gap-xs min-h-[52px] px-md py-md rounded-md bg-expense text-on-expense font-label text-label-lg transition-colors duration-state-change hover:opacity-95"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span>Add Expense</span>
          </button>
        </section>

        <section aria-label="Today's Overview" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-on-surface">Today&apos;s Overview</h2>
            <span className="font-label text-label-sm text-on-surface-variant">
              {formatShortDate(today)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-md">
            <article className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-xs">
              <header className="flex items-center justify-between gap-xs">
                <h3 className="font-label text-label-md text-on-surface-variant">
                  Today&apos;s Sales
                </h3>
                <span className="material-symbols-outlined text-[18px] text-sales" aria-hidden="true">
                  trending_up
                </span>
              </header>
              <p className="font-headline text-headline-lg text-sales tabular-nums">
                {formatINR(totalSales)}
              </p>
            </article>

            <article className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-xs">
              <header className="flex items-center justify-between gap-xs">
                <h3 className="font-label text-label-md text-on-surface-variant">
                  Today&apos;s Expenses
                </h3>
                <span className="material-symbols-outlined text-[18px] text-expense" aria-hidden="true">
                  trending_down
                </span>
              </header>
              <p className="font-headline text-headline-lg text-expense tabular-nums">
                {formatINR(totalExpenses)}
              </p>
            </article>
          </div>

          <article className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h3 className="font-label text-label-md text-on-surface-variant">
                Sales-Expense Difference
              </h3>
              <p
                className={`font-display text-display-sm tabular-nums ${
                  difference < 0 ? 'text-expense' : 'text-on-surface'
                }`}
              >
                {formatINR(difference)}
              </p>
            </div>
            <div className="w-[44px] h-[44px] rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                account_balance_wallet
              </span>
            </div>
          </article>
        </section>

        <section
          aria-label="Payment Split"
          className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-on-surface">Today&apos;s Payment Split</h2>
            <span className="font-label text-label-md text-on-surface-variant tabular-nums">
              {formatINR(totalSales)}
            </span>
          </div>

          <div
            className="w-full h-[12px] rounded-full bg-surface-container-low overflow-hidden flex gap-xs"
            role="img"
            aria-label={`Payment split: ${paymentBreakdown.upiPct}% UPI, ${paymentBreakdown.cashPct}% Cash, ${paymentBreakdown.otherPct}% Other`}
          >
            {totalSales > 0 && (
              <>
                {paymentBreakdown.upiPct > 0 && (
                  <div className="h-full bg-primary" style={{ width: `${paymentBreakdown.upiPct}%` }} />
                )}
                {paymentBreakdown.cashPct > 0 && (
                  <div className="h-full bg-sales" style={{ width: `${paymentBreakdown.cashPct}%` }} />
                )}
                {paymentBreakdown.otherPct > 0 && (
                  <div
                    className="h-full bg-outline"
                    style={{ width: `${paymentBreakdown.otherPct}%` }}
                  />
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-3 gap-sm pt-xs">
            <div className="flex flex-col gap-xs">
              <div className="flex items-center gap-xs">
                <span className="w-[8px] h-[8px] rounded-full bg-primary shrink-0" />
                <span className="font-label text-label-sm text-on-surface-variant">
                  UPI ({paymentBreakdown.upiPct}%)
                </span>
              </div>
              <span className="font-label text-label-lg text-on-surface tabular-nums">
                {formatINR(paymentBreakdown.upi)}
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <div className="flex items-center gap-xs">
                <span className="w-[8px] h-[8px] rounded-full bg-sales shrink-0" />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Cash ({paymentBreakdown.cashPct}%)
                </span>
              </div>
              <span className="font-label text-label-lg text-on-surface tabular-nums">
                {formatINR(paymentBreakdown.cash)}
              </span>
            </div>

            <div className="flex flex-col gap-xs">
              <div className="flex items-center gap-xs">
                <span className="w-[8px] h-[8px] rounded-full bg-outline shrink-0" />
                <span className="font-label text-label-sm text-on-surface-variant">
                  Other ({paymentBreakdown.otherPct}%)
                </span>
              </div>
              <span className="font-label text-label-lg text-on-surface tabular-nums">
                {formatINR(paymentBreakdown.other)}
              </span>
            </div>
          </div>
        </section>

        <section aria-label="Recent Activity" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-on-surface">Recent Activity</h2>
            <Link
              to="/sales"
              className="font-label text-label-lg text-primary min-h-[48px] inline-flex items-center px-sm"
            >
              View All
            </Link>
          </div>

          {recentActivity.length === 0 ? (
            <div className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-sm">
              <div className="w-[48px] h-[48px] rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  storefront
                </span>
              </div>
              <h3 className="font-title text-title-md text-on-surface">No entries recorded yet</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                Tap &ldquo;Add Sale&rdquo; or &ldquo;Add Expense&rdquo; above to get started.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-sm">
              {recentActivity.map((item) => {
                const isSale = item.kind === 'sale';
                return (
                  <Link
                    key={item.id}
                    to={isSale ? '/sales' : '/expenses'}
                    className="p-md rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md min-h-[64px] hover:bg-surface-container-low transition-colors duration-state-change"
                  >
                    <div className="flex items-center gap-md min-w-0">
                      <div
                        className={`w-[40px] h-[40px] rounded-md flex items-center justify-center shrink-0 ${
                          isSale
                            ? 'bg-sales-container text-sales'
                            : 'bg-expense-container text-expense'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                          {isSale ? 'arrow_downward' : 'arrow_upward'}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-title text-title-md text-on-surface truncate">
                          {item.title}
                        </h3>
                        <p className="font-label text-label-sm text-on-surface-variant truncate">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`font-title text-title-md tabular-nums shrink-0 ${
                        isSale ? 'text-sales' : 'text-expense'
                      }`}
                    >
                      {isSale ? '+' : '-'}
                      {formatINR(item.amount)}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <AddSaleSheet open={isAddSaleOpen} onClose={() => setIsAddSaleOpen(false)} />
      <AddExpenseSheet open={isAddExpenseOpen} onClose={() => setIsAddExpenseOpen(false)} />
    </>
  );
}
