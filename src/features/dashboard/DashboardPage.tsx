import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { formatDisplayDate, getTodayDate } from '../../utils/date';
import { formatINR } from '../../utils/format';

export function DashboardPage() {
  const { shop, syncState, pendingCount, triggerSync } = useApp();
  if (!shop) return null;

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
          <Link
            to="/sales?add=1"
            className="inline-flex items-center justify-center gap-xs min-h-[52px] px-md py-md rounded-md bg-sales text-on-sales font-label text-label-lg transition-colors duration-state-change hover:opacity-95"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span>Add Sale</span>
          </Link>

          <Link
            to="/expenses?add=1"
            className="inline-flex items-center justify-center gap-xs min-h-[52px] px-md py-md rounded-md bg-expense text-on-expense font-label text-label-lg transition-colors duration-state-change hover:opacity-95"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              add
            </span>
            <span>Add Expense</span>
          </Link>
        </section>

        <section aria-label="Today's Overview" className="flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-on-surface">Today&apos;s Overview</h2>
            <span className="font-label text-label-sm text-on-surface-variant">
              {formatDisplayDate(getTodayDate())}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-md">
            <article className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-xs">
              <header className="flex items-center justify-between gap-xs">
                <h3 className="font-label text-label-md text-on-surface-variant">Today&apos;s Sales</h3>
                <span className="material-symbols-outlined text-[18px] text-sales" aria-hidden="true">
                  trending_up
                </span>
              </header>
              <p className="font-headline text-headline-lg text-sales tabular-nums">
                {formatINR(0)}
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
                {formatINR(0)}
              </p>
            </article>
          </div>

          <article className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md">
            <div className="flex flex-col gap-xs">
              <h3 className="font-label text-label-md text-on-surface-variant">
                Sales-Expense Difference
              </h3>
              <p className="font-display text-display-sm text-on-surface tabular-nums">
                {formatINR(0)}
              </p>
            </div>
            <div className="w-[44px] h-[44px] rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                account_balance_wallet
              </span>
            </div>
          </article>
        </section>

        <section className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-sm">
          <div className="w-[48px] h-[48px] rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              storefront
            </span>
          </div>
          <h3 className="font-title text-title-md text-on-surface">Ready for your first entry</h3>
          <p className="font-body text-body-md text-on-surface-variant">
            Phase 1 shell is active. Sales &amp; Expense forms will be wired in Phase 2.
          </p>
        </section>
      </main>
    </>
  );
}
