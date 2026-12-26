import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useApp, useT } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { expenseRepo } from '../../db/repositories/expense.repo';
import { salesRepo } from '../../db/repositories/sales.repo';
import { getCategoryLabel } from '../../i18n/translations';
import {
  computeMonthlyReport,
  computeWeeklyBuckets,
  summarizePeriod,
} from '../../services/analytics.service';
import {
  formatDisplayDate,
  formatShortDate,
  getTodayDate,
  parseLocalDate,
  toLocalDateString,
} from '../../utils/date';
import { formatINR } from '../../utils/format';

type ReportTab = 'daily' | 'weekly' | 'monthly';

export function ReportsPage() {
  const { shop, language, syncState, pendingCount, triggerSync } = useApp();
  const t = useT();
  const [tab, setTab] = useState<ReportTab>('daily');

  const todayStr = getTodayDate();
  const todayDate = parseLocalDate(todayStr);

  const [dailyDate, setDailyDate] = useState(todayStr);
  const [weeklyEndDate, setWeeklyEndDate] = useState(todayStr);
  const [monthCursor, setMonthCursor] = useState(() => ({
    year: todayDate.getFullYear(),
    month: todayDate.getMonth(),
  }));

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

  const dailySummary = useMemo(() => {
    const s = allSales.filter((r) => r.businessDate === dailyDate);
    const e = allExpenses.filter((r) => r.expenseDate === dailyDate);
    return summarizePeriod(s, e);
  }, [allSales, allExpenses, dailyDate]);

  const weeklyData = useMemo(
    () => computeWeeklyBuckets(weeklyEndDate, allSales, allExpenses),
    [weeklyEndDate, allSales, allExpenses],
  );

  const monthlyData = useMemo(
    () =>
      computeMonthlyReport(monthCursor.year, monthCursor.month, todayStr, allSales, allExpenses),
    [monthCursor, todayStr, allSales, allExpenses],
  );

  const shiftDaily = (delta: number) => {
    const d = parseLocalDate(dailyDate);
    d.setDate(d.getDate() + delta);
    const next = toLocalDateString(d);
    if (next <= todayStr) setDailyDate(next);
  };

  const shiftWeekly = (deltaWeeks: number) => {
    const d = parseLocalDate(weeklyEndDate);
    d.setDate(d.getDate() + deltaWeeks * 7);
    const next = toLocalDateString(d);
    if (next <= todayStr) setWeeklyEndDate(next);
  };

  const shiftMonth = (deltaMonths: number) => {
    const d = new Date(monthCursor.year, monthCursor.month + deltaMonths, 1);
    const nowMonthStart = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1);
    if (d <= nowMonthStart) {
      setMonthCursor({ year: d.getFullYear(), month: d.getMonth() });
    }
  };

  const isAtCurrentMonth =
    monthCursor.year === todayDate.getFullYear() && monthCursor.month === todayDate.getMonth();

  const maxWeeklyBar = Math.max(
    1,
    ...weeklyData.days.map((d) => Math.max(d.sales, d.expenses)),
  );

  const activeSummary =
    tab === 'daily'
      ? dailySummary
      : tab === 'weekly'
        ? weeklyData.summary
        : monthlyData.summary;

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <h1 className="font-headline text-headline-md text-on-surface">{t.reportsPageTitle}</h1>
        <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
      </header>

      <main className="px-lg flex flex-col gap-xl">
        <div
          className="p-xs rounded-md bg-surface-container-low border border-outline-variant grid grid-cols-3 gap-xs"
          role="tablist"
          aria-label="Report period"
        >
          {(
            [
              { id: 'daily', label: t.daily },
              { id: 'weekly', label: t.weekly },
              { id: 'monthly', label: t.monthly },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`min-h-[44px] rounded-sm flex items-center justify-center font-label ${
                  active
                    ? 'bg-surface-container-lowest text-primary text-label-lg border border-outline-variant'
                    : 'text-on-surface-variant text-label-md hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between p-sm rounded-md bg-surface-container-lowest border border-outline-variant">
          <button
            type="button"
            aria-label="Previous period"
            onClick={() => {
              if (tab === 'daily') shiftDaily(-1);
              else if (tab === 'weekly') shiftWeekly(-1);
              else shiftMonth(-1);
            }}
            className="w-[44px] h-[44px] rounded-md flex items-center justify-center text-on-surface hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              chevron_left
            </span>
          </button>

          <span className="font-title text-title-md text-on-surface text-center">
            {tab === 'daily'
              ? formatDisplayDate(dailyDate)
              : tab === 'weekly'
                ? `${formatShortDate(weeklyData.startDateStr).slice(0, 6)} – ${formatShortDate(weeklyData.endDateStr)}`
                : monthlyData.monthLabel}
          </span>

          <button
            type="button"
            aria-label="Next period"
            disabled={
              tab === 'daily'
                ? dailyDate >= todayStr
                : tab === 'weekly'
                  ? weeklyEndDate >= todayStr
                  : isAtCurrentMonth
            }
            onClick={() => {
              if (tab === 'daily') shiftDaily(1);
              else if (tab === 'weekly') shiftWeekly(1);
              else shiftMonth(1);
            }}
            className="w-[44px] h-[44px] rounded-md flex items-center justify-center text-on-surface hover:bg-surface-container-low disabled:text-outline disabled:opacity-40"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>

        <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
          <div className="grid grid-cols-2 gap-md pb-md border-b border-outline-variant">
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                {tab === 'weekly'
                  ? t.totalWeeklySales
                  : tab === 'monthly'
                    ? t.totalMonthlySales
                    : t.totalSales}
              </span>
              <span className="font-headline text-headline-lg text-sales tabular-nums">
                {formatINR(activeSummary.totalSales)}
              </span>
            </div>
            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-md text-on-surface-variant">
                {tab === 'weekly'
                  ? t.totalWeeklyExpenses
                  : tab === 'monthly'
                    ? t.totalMonthlyExpenses
                    : t.totalExpenses}
              </span>
              <span className="font-headline text-headline-lg text-expense tabular-nums">
                {formatINR(activeSummary.totalExpenses)}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-title text-title-md text-on-surface">{t.salesExpenseDiff}</span>
            <span
              className={`font-headline text-headline-lg tabular-nums ${
                activeSummary.difference < 0 ? 'text-expense' : 'text-on-surface'
              }`}
            >
              {formatINR(activeSummary.difference)}
            </span>
          </div>
        </section>

        {tab === 'daily' && (
          <>
            <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
              <h2 className="font-title text-title-md text-on-surface">{t.salesByPayment}</h2>
              <div className="flex flex-col gap-md">
                <div>
                  <div className="flex items-center justify-between mb-xs">
                    <span className="font-body text-body-md text-on-surface">
                      {t.upi} ({dailySummary.paymentBreakdown.upiPct}%)
                    </span>
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {formatINR(dailySummary.paymentBreakdown.upi)}
                    </span>
                  </div>
                  <div className="w-full h-[8px] rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${dailySummary.paymentBreakdown.upiPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-xs">
                    <span className="font-body text-body-md text-on-surface">
                      {t.cash} ({dailySummary.paymentBreakdown.cashPct}%)
                    </span>
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {formatINR(dailySummary.paymentBreakdown.cash)}
                    </span>
                  </div>
                  <div className="w-full h-[8px] rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full bg-sales rounded-full"
                      style={{ width: `${dailySummary.paymentBreakdown.cashPct}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-xs">
                    <span className="font-body text-body-md text-on-surface">
                      {t.other} ({dailySummary.paymentBreakdown.otherPct}%)
                    </span>
                    <span className="font-title text-title-md text-on-surface tabular-nums">
                      {formatINR(dailySummary.paymentBreakdown.other)}
                    </span>
                  </div>
                  <div className="w-full h-[8px] rounded-full bg-surface-container-low overflow-hidden">
                    <div
                      className="h-full bg-outline rounded-full"
                      style={{ width: `${dailySummary.paymentBreakdown.otherPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
              <h2 className="font-title text-title-md text-on-surface">{t.expensesByCategory}</h2>
              {dailySummary.expenseCategories.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  {t.noExpensesForDay}
                </p>
              ) : (
                <div className="flex flex-col gap-sm">
                  {dailySummary.expenseCategories.map((cat, idx) => (
                    <div
                      key={cat.category}
                      className={`flex items-center justify-between py-xs ${
                        idx > 0 ? 'border-t border-outline-variant' : ''
                      }`}
                    >
                      <span className="font-body text-body-md text-on-surface">
                        {getCategoryLabel(cat.category, language)}
                      </span>
                      <span className="font-label text-label-lg text-expense tabular-nums">
                        {formatINR(cat.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'weekly' && (
          <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-on-surface">{t.sevenDayComparison}</h2>
              <div className="flex items-center gap-md">
                <span className="inline-flex items-center gap-xs">
                  <span className="w-[8px] h-[8px] rounded-full bg-sales" />
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t.salesShort}
                  </span>
                </span>
                <span className="inline-flex items-center gap-xs">
                  <span className="w-[8px] h-[8px] rounded-full bg-expense" />
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {t.expensesShort}
                  </span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-sm items-end h-[140px] pt-md border-b border-outline-variant pb-sm">
              {weeklyData.days.map((day) => {
                const salesH =
                  day.sales > 0 ? Math.max(6, Math.round((day.sales / maxWeeklyBar) * 100)) : 2;
                const expH =
                  day.expenses > 0
                    ? Math.max(6, Math.round((day.expenses / maxWeeklyBar) * 100))
                    : 2;
                return (
                  <div
                    key={day.dateStr}
                    className="flex flex-col items-center gap-xs h-full justify-end"
                  >
                    <div className="w-full flex items-end justify-center gap-xs h-[100px]">
                      <div className="w-sm rounded-t-sm bg-sales" style={{ height: `${salesH}%` }} />
                      <div className="w-sm rounded-t-sm bg-expense" style={{ height: `${expH}%` }} />
                    </div>
                    <span
                      className={`font-label text-label-sm ${
                        day.dateStr === todayStr
                          ? 'text-primary font-semibold'
                          : 'text-on-surface-variant'
                      }`}
                    >
                      {day.dayShort}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-sm">
              {[...weeklyData.days].reverse().map((day, idx) => (
                <div
                  key={day.dateStr}
                  className={`flex items-center justify-between py-xs ${
                    idx > 0 ? 'border-t border-outline-variant' : ''
                  }`}
                >
                  <span className="font-body text-body-md text-on-surface">{day.label}</span>
                  <div className="flex items-center gap-lg tabular-nums">
                    <span className="font-label text-label-lg text-sales">
                      +{formatINR(day.sales)}
                    </span>
                    <span className="font-label text-label-md text-expense">
                      -{formatINR(day.expenses)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'monthly' && (
          <>
            <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-on-surface">{t.mtdComparison}</h2>
                {monthlyData.salesDeltaPct !== null && (
                  <span
                    className={`px-md py-xs rounded-full font-label text-label-sm ${
                      monthlyData.salesDeltaPct >= 0
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {monthlyData.salesDeltaPct >= 0 ? '+' : ''}
                    {monthlyData.salesDeltaPct}% {t.vsPrev}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-md">
                <div className="p-md rounded-md bg-surface-container-low">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {t.thisMonthShort} ({monthlyData.currentRangeLabel})
                  </p>
                  <p className="font-title text-title-lg text-sales tabular-nums mt-xs">
                    {formatINR(monthlyData.summary.totalSales)}
                  </p>
                  <p className="font-label text-label-sm text-expense tabular-nums">
                    {t.expShort}: {formatINR(monthlyData.summary.totalExpenses)}
                  </p>
                </div>

                <div className="p-md rounded-md bg-surface-container-low">
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {t.prevMonthShort} ({monthlyData.previousRangeLabel})
                  </p>
                  <p className="font-title text-title-lg text-on-surface tabular-nums mt-xs">
                    {formatINR(monthlyData.prevMtdSales)}
                  </p>
                  <p className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {t.expShort}: {formatINR(monthlyData.prevMtdExpenses)}
                  </p>
                </div>
              </div>
            </section>

            <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
              <h2 className="font-title text-title-md text-on-surface">{t.expensesByCategory}</h2>
              {monthlyData.summary.expenseCategories.length === 0 ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  {t.noExpensesForMonth}
                </p>
              ) : (
                <div className="flex flex-col gap-sm">
                  {monthlyData.summary.expenseCategories.map((cat, idx) => (
                    <div
                      key={cat.category}
                      className={`flex items-center justify-between py-xs ${
                        idx > 0 ? 'border-t border-outline-variant' : ''
                      }`}
                    >
                      <span className="font-body text-body-md text-on-surface">
                        {getCategoryLabel(cat.category, language)}
                      </span>
                      <span className="font-label text-label-lg text-expense tabular-nums">
                        {formatINR(cat.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </>
  );
}
