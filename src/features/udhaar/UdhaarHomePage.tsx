import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { useApp, useT } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { udhaarRepo } from '../../db/repositories/udhaar.repo';
import { computeUdhaarSummary } from '../../services/udhaar.service';
import { formatDisplayDate } from '../../utils/date';
import { formatINR } from '../../utils/format';
import { QuickUdhaarSheet } from './QuickUdhaarSheet';

export function UdhaarHomePage() {
  const { shop, language, setLanguage, syncState, pendingCount, triggerSync } = useApp();
  const t = useT();
  const [search, setSearch] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);

  const customers =
    useLiveQuery(async () => {
      if (!shop) return [];
      return udhaarRepo.listCustomers(shop.shopCode);
    }, [shop?.shopCode]) ?? [];

  const entries =
    useLiveQuery(async () => {
      if (!shop) return [];
      return udhaarRepo.listEntriesByShop(shop.shopCode);
    }, [shop?.shopCode]) ?? [];

  const summary = useMemo(
    () => computeUdhaarSummary(customers, entries),
    [customers, entries],
  );

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return summary.list;
    return summary.list.filter(
      (item) =>
        item.customer.name.toLowerCase().includes(q) ||
        (item.customer.phone && item.customer.phone.includes(q)),
    );
  }, [summary.list, search]);

  if (!shop) return null;

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <div className="min-w-0 flex flex-col gap-xs">
          <h1 className="font-headline text-headline-md text-on-surface truncate">
            {shop.shopName}
          </h1>
          <div className="flex items-center gap-xs flex-wrap">
            <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => void setLanguage(language === 'hi' ? 'en' : 'hi')}
          className="min-h-[44px] px-md rounded-full bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-md shrink-0 hover:bg-surface-container-low"
        >
          {language === 'hi' ? 'English' : 'हिन्दी'}
        </button>
      </header>

      <main className="px-lg flex flex-col gap-lg pb-3xl">
        {/* Total To Collect Hero Card */}
        <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-surface-variant">
              {t.totalToCollect}
            </span>
            <p className="font-display text-display-lg text-expense tabular-nums">
              {formatINR(summary.totalDue)}
            </p>
            <span className="font-label text-label-sm text-on-surface-variant">
              {t.customersWithDue(summary.dueCustomerCount)}
            </span>
          </div>
          <div className="w-[48px] h-[48px] rounded-md bg-expense-container text-expense flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
              menu_book
            </span>
          </div>
        </section>

        {/* Search Customer */}
        {customers.length > 0 && (
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-[20px] text-on-surface-variant absolute left-lg pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchCustomer}
              className="w-full min-h-[48px] pl-3xl pr-lg py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
            />
          </div>
        )}

        {/* Customer List */}
        {customers.length === 0 ? (
          <section className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-sm">
            <div className="w-[52px] h-[52px] rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                person_add
              </span>
            </div>
            <h2 className="font-title text-title-md text-on-surface">{t.noCustomersTitle}</h2>
            <p className="font-body text-body-md text-on-surface-variant">{t.noCustomersDesc}</p>
          </section>
        ) : filteredList.length === 0 ? (
          <section className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant text-center">
            <p className="font-body text-body-md text-on-surface-variant">{t.noSearchMatch}</p>
          </section>
        ) : (
          <section className="flex flex-col gap-sm">
            {filteredList.map(({ customer, balance, lastActivityAt }) => (
              <Link
                key={customer.id}
                to={`/udhaar/${customer.id}`}
                className="p-md rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md min-h-[68px] hover:bg-surface-container-low transition-colors duration-state-change"
              >
                <div className="flex items-center gap-md min-w-0">
                  <div className="w-[44px] h-[44px] rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-title text-title-md shrink-0">
                    {customer.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-title text-title-md text-on-surface truncate">
                      {customer.name}
                    </h2>
                    <p className="font-label text-label-sm text-on-surface-variant truncate">
                      {customer.phone ? `${customer.phone} · ` : ''}
                      {formatDisplayDate(lastActivityAt.slice(0, 10))}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  {balance > 0 ? (
                    <>
                      <p className="font-title text-title-md text-expense tabular-nums">
                        {formatINR(balance)}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {t.dueLabel}
                      </p>
                    </>
                  ) : balance < 0 ? (
                    <>
                      <p className="font-title text-title-md text-sales tabular-nums">
                        {formatINR(Math.abs(balance))}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {t.advanceLabel}
                      </p>
                    </>
                  ) : (
                    <p className="font-label text-label-md text-sales">{t.settled}</p>
                  )}
                </div>
              </Link>
            ))}
          </section>
        )}
      </main>

      {/* Big Thumb-Friendly Add Udhaar CTA */}
      <div className="fixed bottom-[84px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-lg pointer-events-none z-20">
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="w-full min-h-[54px] px-xl rounded-full bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-sm pointer-events-auto border border-black/10 hover:opacity-95"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            add
          </span>
          <span>{t.addUdhaarBtn}</span>
        </button>
      </div>

      <QuickUdhaarSheet
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        customers={customers}
      />
    </>
  );
}
