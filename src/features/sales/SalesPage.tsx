import { useApp } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';

export function SalesPage() {
  const { syncState, pendingCount, triggerSync } = useApp();

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <div className="min-w-0 flex flex-col gap-xs">
          <h1 className="font-headline text-headline-md text-on-surface">Sales</h1>
          <div className="flex items-center">
            <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
          </div>
        </div>
      </header>

      <main className="px-lg flex flex-col gap-lg">
        <div className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant text-center flex flex-col items-center gap-sm">
          <span className="material-symbols-outlined text-[32px] text-sales" aria-hidden="true">
            payments
          </span>
          <h2 className="font-title text-title-md text-on-surface">Quick-Add Sales</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Coming in Phase 2: 3-second Quick-Add Sale sheet, Today/Yesterday toggle, and history.
          </p>
        </div>
      </main>
    </>
  );
}
