import { useApp } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';

export function ReportsPage() {
  const { syncState, pendingCount, triggerSync } = useApp();

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <h1 className="font-headline text-headline-md text-on-surface">Reports</h1>
        <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
      </header>

      <main className="px-lg flex flex-col gap-lg">
        <div className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant text-center flex flex-col items-center gap-sm">
          <span className="material-symbols-outlined text-[32px] text-primary" aria-hidden="true">
            bar_chart
          </span>
          <h2 className="font-title text-title-md text-on-surface">Daily, Weekly &amp; Monthly</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Coming in Phase 3: Payment split, 7-day bar chart, and MTD comparison.
          </p>
        </div>
      </main>
    </>
  );
}
