import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { expenseRepo } from '../../db/repositories/expense.repo';
import {
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
  type ExpenseRecord,
} from '../../db/schema';
import { getCategoryLabel, getPaymentLabel } from '../../i18n/translations';
import { formatDisplayDate, getTodayDate, toLocalDateString } from '../../utils/date';
import { formatINR } from '../../utils/format';
import { AddExpenseSheet } from './AddExpenseSheet';

type DatePeriod = 'month' | 'today' | 'week' | 'all';

export function ExpensesPage() {
  const { shop, language, syncState, pendingCount, triggerSync, showToast } = useApp();
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isAddOpen, setIsAddOpen] = useState(() => searchParams.get('add') === '1');
  const [editingExpense, setEditingExpense] = useState<ExpenseRecord | null>(null);
  const [selectedExpense, setSelectedExpense] = useState<ExpenseRecord | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<ExpenseRecord | null>(null);

  const [datePeriod, setDatePeriod] = useState<DatePeriod>('month');
  const [categoryFilter, setCategoryFilter] = useState<ExpenseCategory | 'All'>('All');

  const allExpenses =
    useLiveQuery(async () => {
      if (!shop) return [];
      return expenseRepo.listByShop(shop.shopCode);
    }, [shop?.shopCode]) ?? [];

  const today = getTodayDate();

  const filteredExpenses = useMemo(() => {
    const monthStart = `${today.slice(0, 7)}-01`;
    const weekStartDate = new Date();
    weekStartDate.setDate(weekStartDate.getDate() - 6);
    const weekStart = toLocalDateString(weekStartDate);

    return allExpenses.filter((e) => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (datePeriod === 'today') return e.expenseDate === today;
      if (datePeriod === 'week') return e.expenseDate >= weekStart && e.expenseDate <= today;
      if (datePeriod === 'month') return e.expenseDate >= monthStart && e.expenseDate <= today;
      return true;
    });
  }, [allExpenses, datePeriod, categoryFilter, today]);

  const periodTotal = useMemo(
    () => filteredExpenses.reduce((sum, item) => sum + item.amount, 0),
    [filteredExpenses],
  );

  const periodLabel =
    datePeriod === 'month'
      ? t.thisMonth
      : datePeriod === 'today'
        ? t.today
        : datePeriod === 'week'
          ? t.last7Days
          : t.allTime;

  const closeAddSheet = () => {
    setIsAddOpen(false);
    setEditingExpense(null);
    if (searchParams.has('add')) {
      searchParams.delete('add');
      setSearchParams(searchParams, { replace: true });
    }
  };

  const handleConfirmDelete = async () => {
    if (!expenseToDelete) return;
    await expenseRepo.softDelete(expenseToDelete.id);
    setExpenseToDelete(null);
    setSelectedExpense(null);
    showToast(t.expenseDeleted);
    void triggerSync();
  };

  return (
    <>
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10">
        <div className="min-w-0 flex flex-col gap-xs">
          <h1 className="font-headline text-headline-md text-on-surface">{t.expensesPageTitle}</h1>
          <div className="flex items-center">
            <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingExpense(null);
            setIsAddOpen(true);
          }}
          className="inline-flex items-center justify-center gap-xs min-h-[48px] px-lg rounded-md bg-expense text-on-expense font-label text-label-lg shrink-0 hover:opacity-95"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span>{t.addExpense}</span>
        </button>
      </header>

      <main className="px-lg flex flex-col gap-xl">
        <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-md text-on-surface-variant">
              {t.totalExpensesLabel} · {periodLabel}
            </span>
            <p className="font-display text-display-sm text-expense tabular-nums">
              {formatINR(periodTotal)}
            </p>
          </div>
          <div className="w-[44px] h-[44px] rounded-md bg-expense-container text-expense flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              receipt_long
            </span>
          </div>
        </section>

        <div className="flex flex-col gap-sm">
          <div className="flex items-center gap-sm overflow-x-auto pb-xs" role="group" aria-label="Filter by date">
            {(
              [
                { id: 'month', label: t.thisMonth },
                { id: 'today', label: t.today },
                { id: 'week', label: t.last7Days },
                { id: 'all', label: t.allTime },
              ] as const
            ).map((chip) => {
              const active = datePeriod === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDatePeriod(chip.id)}
                  className={`min-h-[44px] px-lg rounded-full font-label text-label-md shrink-0 ${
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

          <div className="flex items-center gap-sm overflow-x-auto pb-xs" role="group" aria-label="Filter by category">
            <button
              type="button"
              aria-pressed={categoryFilter === 'All'}
              onClick={() => setCategoryFilter('All')}
              className={`min-h-[40px] px-md rounded-full font-label text-label-md shrink-0 ${
                categoryFilter === 'All'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
              }`}
            >
              {t.allCategories}
            </button>
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCategoryFilter(cat)}
                  className={`min-h-[40px] px-md rounded-full font-label text-label-md shrink-0 ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                  }`}
                >
                  {getCategoryLabel(cat, language)}
                </button>
              );
            })}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <section className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col items-center text-center gap-sm">
            <div className="w-[48px] h-[48px] rounded-full bg-expense-container text-expense flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                receipt_long
              </span>
            </div>
            <h2 className="font-title text-title-md text-on-surface">{t.noExpensesFound}</h2>
            <p className="font-body text-body-md text-on-surface-variant">{t.noExpensesDesc}</p>
          </section>
        ) : (
          <section className="flex flex-col gap-sm">
            {filteredExpenses.map((expense) => (
              <button
                key={expense.id}
                type="button"
                onClick={() => setSelectedExpense(expense)}
                className="w-full text-left p-md rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md min-h-[68px] hover:bg-surface-container-low"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface truncate">
                    {expense.title}
                  </p>
                  <p className="font-label text-label-sm text-on-surface-variant">
                    {getCategoryLabel(expense.category, language)} ·{' '}
                    {getPaymentLabel(expense.paymentMethod, language)} ·{' '}
                    {formatDisplayDate(expense.expenseDate)}
                  </p>
                </div>
                <p className="font-title text-title-md text-expense tabular-nums shrink-0">
                  {formatINR(expense.amount)}
                </p>
              </button>
            ))}
          </section>
        )}
      </main>

      <AddExpenseSheet open={isAddOpen} onClose={closeAddSheet} editingExpense={editingExpense} />

      <BottomSheet
        open={Boolean(selectedExpense)}
        onClose={() => setSelectedExpense(null)}
        title={t.expenseDetails}
      >
        {selectedExpense && (
          <div className="flex flex-col gap-lg">
            <div className="p-lg rounded-lg bg-surface-container-low border border-outline-variant flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                {selectedExpense.title}
              </span>
              <span className="font-display text-display-sm text-expense tabular-nums">
                {formatINR(selectedExpense.amount)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-md">
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t.categoryLabel}
                </span>
                <span className="font-body text-body-lg text-on-surface">
                  {getCategoryLabel(selectedExpense.category, language)}
                </span>
              </div>
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t.paymentMethod}
                </span>
                <span className="font-body text-body-lg text-on-surface">
                  {getPaymentLabel(selectedExpense.paymentMethod, language)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                {t.dateLabel}
              </span>
              <span className="font-body text-body-md text-on-surface">
                {formatDisplayDate(selectedExpense.expenseDate)}
              </span>
            </div>

            {selectedExpense.description && (
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-sm text-on-surface-variant">
                  {t.descriptionLabel}
                </span>
                <span className="font-body text-body-md text-on-surface">
                  {selectedExpense.description}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-sm pt-sm">
              <button
                type="button"
                onClick={() => {
                  setEditingExpense(selectedExpense);
                  setSelectedExpense(null);
                  setIsAddOpen(true);
                }}
                className="min-h-[48px] px-md rounded-md bg-primary text-on-primary font-label text-label-lg"
              >
                {t.edit}
              </button>
              <button
                type="button"
                onClick={() => setExpenseToDelete(selectedExpense)}
                className="min-h-[48px] px-md rounded-md bg-error-container text-on-error-container font-label text-label-lg"
              >
                {t.deleteExpense}
              </button>
            </div>
          </div>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(expenseToDelete)}
        title={t.deleteExpenseTitle}
        message={t.deleteExpenseMsg}
        confirmLabel={t.deleteExpense}
        destructive
        onCancel={() => setExpenseToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
