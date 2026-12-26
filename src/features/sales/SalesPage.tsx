import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { salesRepo } from '../../db/repositories/sales.repo';
import type { SaleRecord } from '../../db/schema';
import { getPaymentLabel } from '../../i18n/translations';
import {
  formatDisplayDate,
  formatTimeFromISO,
  getTodayDate,
  getYesterdayDate,
  toLocalDateString,
} from '../../utils/date';
import { formatINR } from '../../utils/format';
import { AddSaleSheet } from './AddSaleSheet';

type DateFilter = 'all' | 'today' | 'yesterday' | 'week';

export function SalesPage() {
  const { shop, language, syncState, pendingCount, triggerSync, showToast } = useApp();
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isAddOpen, setIsAddOpen] = useState(() => searchParams.get('add') === '1');
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [selectedSale, setSelectedSale] = useState<SaleRecord | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<SaleRecord | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');

  const allSales =
    useLiveQuery(async () => {
      if (!shop) return [];
      return salesRepo.listByShop(shop.shopCode);
    }, [shop?.shopCode]) ?? [];

  const today = getTodayDate();
  const yesterday = getYesterdayDate();

  const todaySales = useMemo(() => allSales.filter((s) => s.businessDate === today), [allSales, today]);
  const todaySummary = useMemo(() => {
    let total = 0;
    let cash = 0;
    let upi = 0;
    let other = 0;
    for (const s of todaySales) {
      total += s.amount;
      if (s.paymentMethod === 'Cash') cash += s.amount;
      else if (s.paymentMethod === 'UPI') upi += s.amount;
      else other += s.amount;
    }
    return { total, cash, upi, other, count: todaySales.length };
  }, [todaySales]);

  const filteredSales = useMemo(() => {
    if (dateFilter === 'today') return allSales.filter((s) => s.businessDate === today);
    if (dateFilter === 'yesterday') return allSales.filter((s) => s.businessDate === yesterday);
    if (dateFilter === 'week') {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - 6);
      const startStr = toLocalDateString(weekStart);
      return allSales.filter((s) => s.businessDate >= startStr && s.businessDate <= today);
    }
    return allSales;
  }, [allSales, dateFilter, today, yesterday]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, { total: number; items: SaleRecord[] }>();
    for (const s of filteredSales) {
      const group = map.get(s.businessDate) ?? { total: 0, items: [] };
      group.total += s.amount;
      group.items.push(s);
      map.set(s.businessDate, group);
    }
    return Array.from(map.entries());
  }, [filteredSales]);

  const closeAddSheet = () => {
    setIsAddOpen(false);
    setEditingSale(null);
    if (searchParams.has('add')) {
      searchParams.delete('add');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleConfirmDelete = async () => {
    if (!saleToDelete) return;
    await salesRepo.softDelete(saleToDelete.id);
    setSaleToDelete(null);
    setSelectedSale(null);
    showToast(t.saleDeleted);
    void triggerSync();
  };

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <div className="min-w-0 flex flex-col gap-xs">
          <h1 className="font-headline text-headline-md text-on-surface">{t.salesPageTitle}</h1>
          <div className="flex items-center">
            <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingSale(null);
            setIsAddOpen(true);
          }}
          className="inline-flex items-center justify-center gap-xs min-h-[48px] px-lg rounded-md bg-sales text-on-sales font-label text-label-lg shrink-0 hover:opacity-95"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span>{t.addSale}</span>
        </button>
      </header>

      <main className="px-lg flex flex-col gap-xl">
        <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              {t.todayTotalSales}
            </span>
            <span className="font-label text-label-sm text-on-surface-variant">
              {t.entriesCount(todaySummary.count)}
            </span>
          </div>
          <p className="font-display text-display-sm text-sales tabular-nums">
            {formatINR(todaySummary.total)}
          </p>
          <div className="grid grid-cols-3 gap-sm pt-sm border-t border-outline-variant">
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">{t.upi}</p>
              <p className="font-label text-label-lg text-on-surface tabular-nums">
                {formatINR(todaySummary.upi)}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">{t.cash}</p>
              <p className="font-label text-label-lg text-on-surface tabular-nums">
                {formatINR(todaySummary.cash)}
              </p>
            </div>
            <div>
              <p className="font-label text-label-sm text-on-surface-variant">{t.other}</p>
              <p className="font-label text-label-lg text-on-surface tabular-nums">
                {formatINR(todaySummary.other)}
              </p>
            </div>
          </div>
        </section>

        <div className="flex items-center gap-sm overflow-x-auto pb-xs" role="group" aria-label="Filter sales by date">
          {(
            [
              { id: 'all', label: t.allDates },
              { id: 'today', label: t.today },
              { id: 'yesterday', label: t.yesterday },
              { id: 'week', label: t.last7Days },
            ] as const
          ).map((chip) => {
            const active = dateFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDateFilter(chip.id)}
                className={`min-h-[48px] px-lg rounded-full font-label text-label-md shrink-0 ${
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {groupedByDate.length === 0 ? (
          <section className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-sm">
            <div className="w-[48px] h-[48px] rounded-full bg-sales-container text-sales flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                payments
              </span>
            </div>
            <h2 className="font-title text-title-md text-on-surface">{t.noSalesRecorded}</h2>
            <p className="font-body text-body-md text-on-surface-variant">{t.noSalesDesc}</p>
          </section>
        ) : (
          groupedByDate.map(([dateStr, group]) => (
            <section key={dateStr} className="flex flex-col gap-sm">
              <div className="flex items-center justify-between px-xs">
                <h2 className="font-title text-title-md text-on-surface">
                  {formatDisplayDate(dateStr)}
                </h2>
                <span className="font-title text-title-md text-sales tabular-nums">
                  {formatINR(group.total)}
                </span>
              </div>

              <div className="flex flex-col gap-sm">
                {group.items.map((sale) => (
                  <button
                    key={sale.id}
                    type="button"
                    onClick={() => setSelectedSale(sale)}
                    className="w-full text-left p-md rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md min-h-[64px] hover:bg-surface-container-low"
                  >
                    <div className="min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">
                        {sale.note || `${getPaymentLabel(sale.paymentMethod, language)}`}
                      </p>
                      <p className="font-label text-label-sm text-on-surface-variant">
                        {getPaymentLabel(sale.paymentMethod, language)} ·{' '}
                        {formatTimeFromISO(sale.createdAt)}
                      </p>
                    </div>
                    <p className="font-title text-title-md text-sales tabular-nums shrink-0">
                      {formatINR(sale.amount)}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          ))
        )}
      </main>

      <AddSaleSheet open={isAddOpen} onClose={closeAddSheet} editingSale={editingSale} />

      <BottomSheet
        open={Boolean(selectedSale)}
        onClose={() => setSelectedSale(null)}
        title={t.saleDetails}
      >
        {selectedSale && (
          <div className="flex flex-col gap-lg">
            <div className="p-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">{t.amount}</span>
              <span className="font-display text-display-sm text-sales tabular-nums">
                {formatINR(selectedSale.amount)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-md">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t.paymentMethod}
                </span>
                <span className="font-body text-body-lg text-on-surface">
                  {getPaymentLabel(selectedSale.paymentMethod, language)}
                </span>
              </div>
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t.dateLabel}
                </span>
                <span className="font-body text-body-md text-on-surface">
                  {formatDisplayDate(selectedSale.businessDate)}
                </span>
              </div>
            </div>

            {selectedSale.note && (
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-variant">{t.note}</span>
                <span className="font-body text-body-md text-on-surface">{selectedSale.note}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-sm pt-sm">
              <button
                type="button"
                onClick={() => {
                  setEditingSale(selectedSale);
                  setSelectedSale(null);
                  setIsAddOpen(true);
                }}
                className="min-h-[48px] px-md rounded-md bg-primary text-on-primary font-label text-label-lg"
              >
                {t.edit}
              </button>
              <button
                type="button"
                onClick={() => setSaleToDelete(selectedSale)}
                className="min-h-[48px] px-md rounded-md bg-error-container text-on-error-container font-label text-label-lg"
              >
                {t.deleteSale}
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(saleToDelete)}
        title={t.deleteSaleTitle}
        message={t.deleteSaleMsg}
        confirmLabel={t.deleteSale}
        destructive
        onCancel={() => setSaleToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
