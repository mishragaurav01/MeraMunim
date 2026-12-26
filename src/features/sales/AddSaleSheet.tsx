import { useEffect, useState, type FormEvent } from 'react';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { salesRepo } from '../../db/repositories/sales.repo';
import { PAYMENT_METHODS, type PaymentMethod, type SaleRecord } from '../../db/schema';
import { getPaymentLabel } from '../../i18n/translations';
import { getTodayDate, getYesterdayDate } from '../../utils/date';
import { formatRupeeInput, parseRupeeInput } from '../../utils/format';

interface AddSaleSheetProps {
  open: boolean;
  onClose: () => void;
  editingSale?: SaleRecord | null;
}

export function AddSaleSheet({ open, onClose, editingSale }: AddSaleSheetProps) {
  const { shop, language, showToast, triggerSync } = useApp();
  const t = useT();
  const today = getTodayDate();
  const yesterday = getYesterdayDate();

  const [amountDisplay, setAmountDisplay] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [businessDate, setBusinessDate] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSale) {
      setAmountDisplay(formatRupeeInput(String(editingSale.amount)));
      setPaymentMethod(editingSale.paymentMethod);
      setBusinessDate(editingSale.businessDate);
      setShowDatePicker(
        editingSale.businessDate !== today && editingSale.businessDate !== yesterday,
      );
      setNote(editingSale.note ?? '');
    } else {
      setAmountDisplay('');
      setPaymentMethod('UPI');
      setBusinessDate(today);
      setShowDatePicker(false);
      setNote('');
    }
  }, [open, editingSale, today, yesterday]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!shop) return;
    setError('');

    const amount = parseRupeeInput(amountDisplay);
    if (amountDisplay.trim() === '' || amount < 0) {
      setError('कृपया सही रकम डालें / Please enter a valid amount.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingSale) {
        await salesRepo.update(editingSale.id, {
          amount,
          paymentMethod,
          businessDate,
          note,
        });
        showToast(t.saleUpdated);
      } else {
        await salesRepo.create({
          shopCode: shop.shopCode,
          amount,
          paymentMethod,
          businessDate,
          note,
        });
        showToast(t.saleSaved);
      }
      onClose();
      void triggerSync();
    } catch {
      setError('सेव नहीं हो सका / Could not save sale.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editingSale ? t.editSale : t.addSale}
      subtitle={editingSale ? t.updateSaleSubtitle : t.saleSubtitle}
    >
      <form className="flex flex-col gap-xl" onSubmit={handleSubmit}>
        <label className="flex flex-col gap-xs w-full">
          <span className="font-label text-label-md text-on-surface">{t.amount}</span>
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="absolute left-lg font-headline text-display-sm text-on-surface-variant select-none"
            >
              ₹
            </span>
            <input
              type="tel"
              inputMode="numeric"
              autoFocus
              value={amountDisplay}
              onChange={(e) => setAmountDisplay(formatRupeeInput(e.target.value))}
              placeholder="0"
              className="w-full min-h-[64px] pl-3xl pr-lg py-md rounded-md bg-surface-container-low border-2 border-primary font-display text-display-lg text-on-surface tabular-nums placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none"
            />
          </div>
        </label>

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
                  className={`min-h-[52px] px-md rounded-md font-label text-label-lg transition-colors duration-state-change ${
                    selected
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low'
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
              aria-pressed={businessDate === today && !showDatePicker}
              onClick={() => {
                setBusinessDate(today);
                setShowDatePicker(false);
              }}
              className={`min-h-[48px] px-sm rounded-md font-label text-label-md ${
                businessDate === today && !showDatePicker
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
              }`}
            >
              {t.today}
            </button>
            <button
              type="button"
              aria-pressed={businessDate === yesterday && !showDatePicker}
              onClick={() => {
                setBusinessDate(yesterday);
                setShowDatePicker(false);
              }}
              className={`min-h-[48px] px-sm rounded-md font-label text-label-md ${
                businessDate === yesterday && !showDatePicker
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
              value={businessDate}
              max={today}
              onChange={(e) => {
                if (e.target.value) setBusinessDate(e.target.value);
              }}
              className="w-full min-h-[48px] px-lg py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none"
            />
          )}
        </div>

        <label className="flex flex-col gap-xs w-full">
          <span className="font-label text-label-md text-on-surface">{t.note}</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.saleNotePlaceholder}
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
