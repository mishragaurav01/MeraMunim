import { Link } from 'react-router-dom';
import { useApp, useT } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';

export function OtherHisabPage() {
  const { syncState, pendingCount, triggerSync } = useApp();
  const t = useT();

  const items = [
    {
      to: '/sales',
      title: t.salesTitle,
      desc: t.salesDesc,
      icon: 'payments',
      iconClasses: 'bg-sales-container text-sales',
    },
    {
      to: '/expenses',
      title: t.expensesTitle,
      desc: t.expensesDesc,
      icon: 'receipt_long',
      iconClasses: 'bg-expense-container text-expense',
    },
    {
      to: '/reports',
      title: t.reportsTitle,
      desc: t.reportsDesc,
      icon: 'bar_chart',
      iconClasses: 'bg-primary-container text-on-primary-container',
    },
  ];

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <h1 className="font-headline text-headline-md text-on-surface">{t.otherHisabTitle}</h1>
        <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
      </header>

      <main className="px-lg flex flex-col gap-md">
        <p className="font-body text-body-md text-on-surface-variant">{t.otherHisabDesc}</p>

        <div className="flex flex-col gap-sm">
          {items.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md min-h-[76px] hover:bg-surface-container-low transition-colors duration-state-change"
            >
              <div className="flex items-center gap-md min-w-0">
                <div
                  className={`w-[44px] h-[44px] rounded-md flex items-center justify-center shrink-0 ${item.iconClasses}`}
                >
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    {item.icon}
                  </span>
                </div>
                <div className="min-w-0">
                  <h2 className="font-title text-title-md text-on-surface">{item.title}</h2>
                  <p className="font-body text-body-md text-on-surface-variant">{item.desc}</p>
                </div>
              </div>
              <span
                className="material-symbols-outlined text-[22px] text-on-surface-variant shrink-0"
                aria-hidden="true"
              >
                chevron_right
              </span>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}
