import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { udhaarRepo } from '../../db/repositories/udhaar.repo';
import type { CustomerRecord, UdhaarEntryRecord, UdhaarEntryType } from '../../db/schema';
import { getTodayDate, getYesterdayDate } from '../../utils/date';
import { formatRupeeInput, parseRupeeInput } from '../../utils/format';
import { parseSpokenUdhaar } from '../../utils/voice-parse';

interface QuickUdhaarSheetProps {
  open: boolean;
  onClose: () => void;
  customers: CustomerRecord[];
  preselectedCustomer?: CustomerRecord | null;
  initialType?: UdhaarEntryType;
  editingEntry?: UdhaarEntryRecord | null;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const QUICK_AMOUNTS = [100, 200, 500, 1000] as const;

export function QuickUdhaarSheet({
  open,
  onClose,
  customers,
  preselectedCustomer,
  initialType = 'gave',
  editingEntry,
}: QuickUdhaarSheetProps) {
  const { shop, language, showToast, triggerSync } = useApp();
  const t = useT();
  const today = getTodayDate();
  const yesterday = getYesterdayDate();

  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [entryType, setEntryType] = useState<UdhaarEntryType>(initialType);
  const [amountDisplay, setAmountDisplay] = useState('');
  const [entryDate, setEntryDate] = useState(today);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [note, setNote] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const supportsVoice = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  useEffect(() => {
    if (!open) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    setError('');
    if (editingEntry) {
      setSelectedCustomerId(editingEntry.customerId);
      setCustomerName('');
      setCustomerPhone('');
      setEntryType(editingEntry.type);
      setAmountDisplay(formatRupeeInput(String(editingEntry.amount)));
      setEntryDate(editingEntry.entryDate);
      setShowDatePicker(
        editingEntry.entryDate !== today && editingEntry.entryDate !== yesterday,
      );
      setNote(editingEntry.note ?? '');
      setShowExtras(Boolean(editingEntry.note || editingEntry.entryDate !== today));
    } else {
      setSelectedCustomerId(preselectedCustomer?.id ?? null);
      setCustomerName('');
      setCustomerPhone('');
      setEntryType(initialType);
      setAmountDisplay('');
      setEntryDate(today);
      setShowDatePicker(false);
      setNote('');
      setShowExtras(false);
    }
  }, [open, editingEntry, preselectedCustomer, initialType, today, yesterday]);

  const matchingCustomers = useMemo(() => {
    if (selectedCustomerId || preselectedCustomer || editingEntry) return [];
    const q = customerName.trim().toLowerCase();
    if (!q) return customers.slice(0, 5);
    return customers.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 5);
  }, [customers, customerName, selectedCustomerId, preselectedCustomer, editingEntry]);

  const selectedCustomerObj = useMemo(() => {
    if (preselectedCustomer) return preselectedCustomer;
    if (!selectedCustomerId) return null;
    return customers.find((c) => c.id === selectedCustomerId) ?? null;
  }, [customers, selectedCustomerId, preselectedCustomer]);

  const handleVoiceInput = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const rec = new Ctor();
    rec.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      const parsed = parseSpokenUdhaar(transcript);
      if (parsed.name && !preselectedCustomer && !editingEntry) {
        const match = customers.find(
          (c) => c.name.toLowerCase() === parsed.name!.toLowerCase(),
        );
        if (match) {
          setSelectedCustomerId(match.id);
        } else {
          setSelectedCustomerId(null);
          setCustomerName(parsed.name);
        }
      }
      if (parsed.amount) {
        setAmountDisplay(formatRupeeInput(String(parsed.amount)));
      }
      if (parsed.type) {
        setEntryType(parsed.type);
      }
      setIsListening(false);
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const saveWithType = async (chosenType: UdhaarEntryType) => {
    if (!shop) return;
    setError('');

    const amount = parseRupeeInput(amountDisplay);
    if (!amountDisplay.trim() || amount <= 0) {
      setError('कृपया सही रकम डालें / Please enter a valid amount.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingEntry) {
        await udhaarRepo.updateEntry(editingEntry.id, {
          type: chosenType,
          amount,
          entryDate,
          note,
        });
        showToast(t.entryUpdated);
      } else {
        let targetCustomerId = selectedCustomerId ?? preselectedCustomer?.id ?? null;

        if (!targetCustomerId) {
          const trimmedName = customerName.trim();
          if (!trimmedName) {
            setError('कृपया ग्राहक का नाम लिखें / Please enter customer name.');
            setIsSaving(false);
            return;
          }
          const existingExact = customers.find(
            (c) => c.name.toLowerCase() === trimmedName.toLowerCase(),
          );
          if (existingExact) {
            targetCustomerId = existingExact.id;
          } else {
            const created = await udhaarRepo.createCustomer({
              shopCode: shop.shopCode,
              name: trimmedName,
              phone: customerPhone,
            });
            targetCustomerId = created.id;
          }
        }

        await udhaarRepo.createEntry({
          shopCode: shop.shopCode,
          customerId: targetCustomerId,
          type: chosenType,
          amount,
          entryDate,
          note,
        });
        showToast(chosenType === 'gave' ? t.udhaarSaved : t.paymentSaved);
      }

      onClose();
      void triggerSync();
    } catch {
      setError('सेव नहीं हो सका, दोबारा कोशिश करें / Could not save. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const showTwoDirectButtons = !preselectedCustomer && !editingEntry;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={
        editingEntry
          ? t.editEntryTitle
          : selectedCustomerObj
            ? selectedCustomerObj.name
            : t.addUdhaarBtn
      }
    >
      <form
        className="flex flex-col gap-lg"
        onSubmit={(e) => {
          e.preventDefault();
          void saveWithType(entryType);
        }}
      >
        {/* 1-Tap Hindi Voice Button */}
        {supportsVoice && !editingEntry && (
          <button
            type="button"
            onClick={handleVoiceInput}
            className={`w-full min-h-[48px] px-md rounded-md font-label text-label-lg inline-flex items-center justify-center gap-sm border transition-colors duration-state-change ${
              isListening
                ? 'bg-primary text-on-primary border-primary animate-pulse'
                : 'bg-primary-container/50 text-on-primary-container border-primary/20 hover:bg-primary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              mic
            </span>
            <span>{isListening ? t.listening : t.speakBtn}</span>
          </button>
        )}

        {/* Field 1: Customer Name (only when not preselected) */}
        {!preselectedCustomer && !editingEntry && (
          <div className="flex flex-col gap-sm">
            {selectedCustomerObj ? (
              <div className="p-md rounded-md bg-primary-container text-on-primary-container flex items-center justify-between">
                <div>
                  <p className="font-title text-title-md">{selectedCustomerObj.name}</p>
                  {selectedCustomerObj.phone && (
                    <p className="font-label text-label-sm">{selectedCustomerObj.phone}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(null);
                    setCustomerName('');
                  }}
                  className="min-h-[40px] px-md rounded-md bg-surface-container-lowest text-primary font-label text-label-md"
                >
                  {t.edit}
                </button>
              </div>
            ) : (
              <>
                <label className="flex flex-col gap-xs w-full">
                  <span className="font-label text-label-md text-on-surface">
                    {t.customerNameLabel}
                  </span>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={t.customerNamePlaceholder}
                    className="w-full min-h-[52px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                  />
                </label>

                {matchingCustomers.length > 0 && (
                  <div className="flex flex-wrap gap-sm">
                    {matchingCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCustomerId(c.id)}
                        className="min-h-[40px] px-md rounded-full bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-md hover:bg-primary-container"
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Field 2: Large Amount Input + Quick Amount Chips */}
        <div className="flex flex-col gap-sm">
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
                autoFocus={Boolean(preselectedCustomer || editingEntry)}
                value={amountDisplay}
                onChange={(e) => setAmountDisplay(formatRupeeInput(e.target.value))}
                placeholder="0"
                className="w-full min-h-[64px] pl-3xl pr-lg py-md rounded-md bg-surface-container-low border-2 border-primary font-display text-display-lg text-on-surface tabular-nums placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none"
              />
            </div>
          </label>

          <div className="grid grid-cols-4 gap-xs">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setAmountDisplay(formatRupeeInput(String(amt)))}
                className="min-h-[40px] rounded-md bg-surface-container-lowest border border-outline-variant font-label text-label-md text-on-surface tabular-nums hover:bg-surface-container-low"
              >
                ₹{amt.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        {/* Toggle for optional Date / Note / Phone */}
        <button
          type="button"
          onClick={() => setShowExtras((v) => !v)}
          className="self-start font-label text-label-md text-primary py-xs"
        >
          {showExtras ? t.hideOptions : t.moreOptions}
        </button>

        {showExtras && (
          <div className="flex flex-col gap-md p-md rounded-md bg-surface-container-low border border-outline-variant">
            {!preselectedCustomer && !editingEntry && !selectedCustomerObj && (
              <label className="flex flex-col gap-xs w-full">
                <span className="font-label text-label-md text-on-surface">
                  {t.customerPhoneLabel}
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={customerPhone}
                  onChange={(e) =>
                    setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                  }
                  placeholder={t.customerPhonePlaceholder}
                  className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                />
              </label>
            )}

            <div className="flex flex-col gap-sm">
              <div className="grid grid-cols-3 gap-sm">
                <button
                  type="button"
                  aria-pressed={entryDate === today && !showDatePicker}
                  onClick={() => {
                    setEntryDate(today);
                    setShowDatePicker(false);
                  }}
                  className={`min-h-[44px] px-sm rounded-md font-label text-label-md ${
                    entryDate === today && !showDatePicker
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                  }`}
                >
                  {t.today}
                </button>
                <button
                  type="button"
                  aria-pressed={entryDate === yesterday && !showDatePicker}
                  onClick={() => {
                    setEntryDate(yesterday);
                    setShowDatePicker(false);
                  }}
                  className={`min-h-[44px] px-sm rounded-md font-label text-label-md ${
                    entryDate === yesterday && !showDatePicker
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
                  className={`min-h-[44px] px-sm rounded-md font-label text-label-md ${
                    showDatePicker
                      ? 'bg-primary-container text-on-primary-container'
                      : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
                  }`}
                >
                  {t.pickDate}
                </button>
              </div>

              {showDatePicker && (
                <input
                  type="date"
                  value={entryDate}
                  max={today}
                  onChange={(e) => {
                    if (e.target.value) setEntryDate(e.target.value);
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
                placeholder={t.notePlaceholder}
                className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-md rounded-md bg-error-container text-on-error-container font-label text-label-md"
          >
            {error}
          </div>
        )}

        {showTwoDirectButtons ? (
          <div className="grid grid-cols-2 gap-sm">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void saveWithType('gave')}
              className="min-h-[54px] px-md rounded-md bg-expense text-on-expense font-label text-label-lg hover:opacity-95 disabled:opacity-60"
            >
              {isSaving ? t.saving : t.gaveUdhaar}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void saveWithType('got')}
              className="min-h-[54px] px-md rounded-md bg-sales text-on-sales font-label text-label-lg hover:opacity-95 disabled:opacity-60"
            >
              {isSaving ? t.saving : t.gotPayment}
            </button>
          </div>
        ) : (
          <button
            type="submit"
            disabled={isSaving}
            className={`w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md font-label text-label-lg hover:opacity-95 disabled:opacity-60 ${
              entryType === 'gave' ? 'bg-expense text-on-expense' : 'bg-sales text-on-sales'
            }`}
          >
            {isSaving ? t.saving : t.save}
          </button>
        )}
      </form>
    </BottomSheet>
  );
}
