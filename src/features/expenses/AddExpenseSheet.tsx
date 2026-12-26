import { useEffect, useState, type FormEvent } from 'react';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { expenseRepo } from '../../db/repositories/expense.repo';
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type ExpenseRecord,
  type PaymentMethod,
} from '../../db/schema';
import { getCategoryLabel, getPaymentLabel } from '../../i18n/translations';
import { getTodayDate, getYesterdayDate } from '../../utils/date';
import { formatRupeeInput, parseRupeeInput } from '../../utils/format';

interface AddExpenseSheetProps {
  open: boolean;
  onClose: () => void;
  editingExpense?: ExpenseRecord | null;
}

export function AddExpenseSheet({ open, onClose, editingExpense }: AddExpenseSheetProps) {
  const { shop, language, showToast, triggerSync } = useApp();
  const t = useT();
  const today = getTodayDate();
  const yesterday = getYesterdayDate();

  const [title, setTitle] = useState('');
  const [amountDisplay, setAmountDisplay] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Other');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [expenseDate, setExpenseDate] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingExpense) {
      setTitle(editingExpense.title);
      setAmountDisplay(formatRupeeInput(String(editingExpense.amount)));
      setCategory(editingExpense.category);
      setPaymentMethod(editingExpense.paymentMethod);
      setExpenseDate(editingExpense.expenseDate);
      setShowDatePicker(
        editingExpense.expenseDate !== today && editingExpense.expenseDate !== yesterday,
      );
      setDescription(editingExpense.description ?? '');
    } else {
      setTitle('');
      setAmountDisplay('');
      setCategory('Other');
      setPaymentMethod('Cash');
      setExpenseDate(today);
      setShowDatePicker(false);
      setDescription('');
    }
  }, [open, editingExpense, today, yesterday]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setError('');

    if (!title.trim()) {
      setError('कृपया खर्चे का नाम लिखें / Please enter an expense title.');
      return;
    }

    const amount = parseRupeeInput(amountDisplay);
    if (amountDisplay.trim() === '' || amount < 0) {
      setError('कृपया सही रकम डालें / Please enter a valid amount.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingExpense) {
        await expenseRepo.update(editingExpense.id, {
          title,
          amount,
          category,
          paymentMethod,
          expenseDate,
          description,
        });
        showToast(t.expenseUpdated);
      } else {
        await expenseRepo.create({
          shopCode: shop.shopCode,
          title,
          amount,
          category,
          paymentMethod,
          expenseDate,
          description,
        });
        showToast(t.expenseSaved);
      }
      onClose();
      void triggerSync();
    } catch {
      setError('सेव नहीं हो सका / Could not save expense.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingExpense ? t.editExpense : t.addExpense}
      subtitle={t.expenseSubtitle}
    >
      <form className="flex flex-col gap-lg" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-xs w-full">
          <span className="font-label text-label-md text-on-surface">{t.expenseTitleLabel}</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.expenseTitlePlaceholder}
            required
            className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-xs w-full">
          <span className="font-label text-label-md text-on-surface">{t.amount} *</span>
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="absolute left-lg font-headline text-headline-lg text-on-surface-variant select-none"
            >
              ₹
            </span>
            <input
              type="tel"
              inputMode="numeric"
              value={amountDisplay}
              onChange={(e) => setAmountDisplay(formatRupeeInput(e.target.value))}
              placeholder="0"
              className="w-full min-h-[56px] pl-3xl pr-lg py-md rounded-md bg-surface-container-low border border-outline-variant font-display text-display-sm text-on-surface tabular-nums placeholder:text-outline focus:border-primary focus:bg-surface-container-lowest focus:outline-none"
            />
          </div>
        </label>

        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface">{t.categoryLabel}</span>
          <div className="flex flex-wrap gap-sm">
            {EXPENSE_CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setCategory(cat)}
                  className={`min-h-[40px] px-md rounded-full font-label text-label-md ${
                    selected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                  }`}
                >
                  {getCategoryLabel(cat, language)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface">{t.paymentMethod}</span>
          <div className="grid grid-cols-3 gap-sm">
            {PAYMENT_METHODS.map((method) => {
              const selected = paymentMethod === method;
              return (
                <button
                  key={method}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPaymentMethod(method)}
                  className={`min-h-[48px] px-md rounded-md font-label text-label-lg ${
                    selected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                  }`}
                >
                  {getPaymentLabel(method, language)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-sm">
          <span className="font-label text-label-md text-on-surface">{t.dateLabel}</span>
          <div className="grid grid-cols-3 gap-sm">
            <button
              type="button"
              aria-pressed={expenseDate === today && !showDatePicker}
              onClick={() => {
                setExpenseDate(today);
                setShowDatePicker(false);
              }}
              className={`min-h-[48px] px-sm rounded-md font-label text-label-md ${
                expenseDate === today && !showDatePicker
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
              }`}
            >
              {t.today}
            </button>
            <button
              type="button"
              aria-pressed={expenseDate === yesterday && !showDatePicker}
              onClick={() => {
                setExpenseDate(yesterday);
                setShowDatePicker(false);
              }}
              className={`min-h-[48px] px-sm rounded-md font-label text-label-md ${
                expenseDate === yesterday && !showDatePicker
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
              }`}
            >
              {t.yesterday}
            </button>
            <button
              type="button"
              aria-pressed={showDatePicker}
              onClick={() => setShowDatePicker(true)}
              className={`min-h-[48px] px-sm rounded-md font-label text-label-md inline-flex items-center justify-center gap-xs ${
                showDatePicker
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                calendar_today
              </span>
              <span>{t.pickDate}</span>
            </button>
          </div>

          {showDatePicker && (
            <input
              type="date"
              value={expenseDate}
              max={today}
              onChange={(e) => {
                if (e.target.value) setExpenseDate(e.target.value);
              }}
              className="w-full min-h-[48px] px-lg py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
          )}
        </div>

        <label className="flex flex-col gap-xs w-full">
          <span className="font-label text-label-md text-on-surface">{t.descriptionLabel}</span>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t.descriptionPlaceholder}
            className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
          />
        </label>

        {error && (
          <div
            role="alert"
            className="p-md rounded-md bg-error-container text-on-error-container font-label text-label-md"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isSaving}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:opacity-95 disabled:opacity-60"
        >
          {isSaving ? t.saving : t.save}
        </button>
      </form>
    </BottomSheet>
  );
}
