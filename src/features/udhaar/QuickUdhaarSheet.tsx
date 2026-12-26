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
    if (!q) return customers.slice(0, 4);
    return customers.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4);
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
      const msg = 'कृपया सही रकम डालें / Please enter a valid amount.';
      setError(msg);
      showToast(msg, 'error');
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
            const msg = 'कृपया ग्राहक का नाम लिखें / Please enter customer name.';
            setError(msg);
            showToast(msg, 'error');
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

  const voiceHeaderButton =
    supportsVoice && !editingEntry ? (
      <button
        type="button"
        onClick={handleVoiceInput}
        className={`min-h-[38px] px-md rounded-full font-label text-label-sm inline-flex items-center gap-xs border transition-colors duration-state-change ${
          isListening
            ? 'bg-primary text-on-primary border-primary animate-pulse'
            : 'bg-primary-container/60 text-on-primary-container border-primary/20'
        }`}
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          mic
        </span>
        <span>{isListening ? '...' : t.speakBtn}</span>
      </button>
    ) : undefined;

  const pinnedFooter = showTwoDirectButtons ? (
    <div className="grid grid-cols-2 gap-sm">
      <button
        type="button"
        disabled={isSaving}
        onClick={() => void saveWithType('gave')}
        className="min-h-[48px] px-md rounded-md bg-expense text-on-expense font-label text-label-lg hover:opacity-95 disabled:opacity-60"
      >
        {isSaving ? t.saving : t.gaveUdhaar}
      </button>
      <button
        type="button"
        disabled={isSaving}
        onClick={() => void saveWithType('got')}
        className="min-h-[48px] px-md rounded-md bg-sales text-on-sales font-label text-label-lg hover:opacity-95 disabled:opacity-60"
      >
        {isSaving ? t.saving : t.gotPayment}
      </button>
    </div>
  ) : (
    <button
      type="button"
      disabled={isSaving}
      onClick={() => void saveWithType(entryType)}
      className={`w-full inline-flex items-center justify-center min-h-[48px] px-xl rounded-md font-label text-label-lg hover:opacity-95 disabled:opacity-60 ${
        entryType === 'gave' ? 'bg-expense text-on-expense' : 'bg-sales text-on-sales'
      }`}
    >
      {isSaving ? t.saving : t.save}
    </button>
  );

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
      headerAction={voiceHeaderButton}
      footer={pinnedFooter}
    >
      <form
        className="flex flex-col gap-md"
        onSubmit={(e) => {
          e.preventDefault();
          void saveWithType(entryType);
        }}
      >
        {/* Field 1: Customer Name (only when not preselected) */}
        {!preselectedCustomer && !editingEntry && (
          <div className="flex flex-col gap-xs">
            {selectedCustomerObj ? (
              <div className="px-md py-sm rounded-md bg-primary-container text-on-primary-container flex items-center justify-between">
                <div className="min-w-0">
                  <p className="font-title text-title-md truncate">{selectedCustomerObj.name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomerId(null);
                    setCustomerName('');
                  }}
                  className="min-h-[36px] px-sm rounded-md bg-surface-container-lowest text-primary font-label text-label-sm"
                >
                  {t.edit}
                </button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  aria-label={t.customerNameLabel}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.customerNamePlaceholder}
                  className="w-full min-h-[46px] px-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                />

                {matchingCustomers.length > 0 && (
                  <div className="flex items-center gap-xs overflow-x-auto pb-xs">
                    {matchingCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCustomerId(c.id)}
                        className="min-h-[34px] px-md rounded-full bg-surface-container-low text-on-surface border border-outline-variant font-label text-label-sm shrink-0 hover:bg-primary-container"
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

        {/* Field 2: Compact Amount Input + Quick Amount Chips */}
        <div className="flex flex-col gap-xs">
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="absolute left-md font-headline text-headline-md text-on-surface-variant select-none"
            >
              ₹
            </span>
            <input
              type="tel"
              inputMode="numeric"
              aria-label={t.amount}
              autoFocus={Boolean(preselectedCustomer || editingEntry)}
              value={amountDisplay}
              onChange={(e) => setAmountDisplay(formatRupeeInput(e.target.value))}
              placeholder="0"
              className="w-full min-h-[52px] pl-2xl pr-md py-sm rounded-md bg-surface-container-low border-2 border-primary font-display text-display-sm text-on-surface tabular-nums placeholder:text-outline focus:bg-surface-container-lowest focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-4 gap-xs">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setAmountDisplay(formatRupeeInput(String(amt)))}
                className="min-h-[36px] rounded-md bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface tabular-nums hover:bg-surface-container-low"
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
          className="self-start font-label text-label-sm text-primary py-xs"
        >
          {showExtras ? t.hideOptions : t.moreOptions}
        </button>

        {showExtras && (
          <div className="flex flex-col gap-sm p-md rounded-md bg-surface-container-low border border-outline-variant">
            {!preselectedCustomer && !editingEntry && !selectedCustomerObj && (
              <label className="flex flex-col gap-xs w-full">
                <span className="font-label text-label-sm text-on-surface">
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
                  className="w-full min-h-[44px] px-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
                />
              </label>
            )}

            <div className="flex flex-col gap-xs">
              <div className="grid grid-cols-3 gap-xs">
                <button
                  type="button"
                  aria-pressed={entryDate === today && !showDatePicker}
                  onClick={() => {
                    setEntryDate(today);
                    setShowDatePicker(false);
                  }}
                  className={`min-h-[40px] px-xs rounded-md font-label text-label-sm ${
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
                  className={`min-h-[40px] px-xs rounded-md font-label text-label-sm ${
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
                  className={`min-h-[40px] px-xs rounded-md font-label text-label-sm ${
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
                  className="w-full min-h-[44px] px-md py-xs rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface focus:border-primary focus:outline-none"
                />
              )}
            </div>

            <label className="flex flex-col gap-xs w-full">
              <span className="font-label text-label-sm text-on-surface">{t.note}</span>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.notePlaceholder}
                className="w-full min-h-[44px] px-md py-sm rounded-md bg-surface-container-lowest border border-outline-variant text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
              />
            </label>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-sm rounded-md bg-error-container text-on-error-container font-label text-label-sm"
          >
            {error}
          </div>
        )}
      </form>
    </BottomSheet>
  );
}
