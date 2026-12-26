import { useMemo, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { udhaarRepo } from '../../db/repositories/udhaar.repo';
import type { UdhaarEntryRecord, UdhaarEntryType } from '../../db/schema';
import { buildWhatsAppReminderUrl } from '../../services/udhaar.service';
import { formatDisplayDate, formatTimeFromISO } from '../../utils/date';
import { formatINR } from '../../utils/format';
import { QuickUdhaarSheet } from './QuickUdhaarSheet';

export function CustomerLedgerPage() {
  const { customerId } = useParams<{ customerId: string }>();
  const navigate = useNavigate();
  const { shop, language, showToast, triggerSync } = useApp();
  const t = useT();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetType, setSheetType] = useState<UdhaarEntryType>('gave');
  const [editingEntry, setEditingEntry] = useState<UdhaarEntryRecord | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<UdhaarEntryRecord | null>(null);
  const [confirmDeleteCustomer, setConfirmDeleteCustomer] = useState(false);

  // Edit customer modal
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');

  const customer = useLiveQuery(async () => {
    if (!customerId) return undefined;
    return udhaarRepo.getCustomer(customerId);
  }, [customerId]);

  const entries =
    useLiveQuery(async () => {
      if (!shop || !customerId) return [];
      return udhaarRepo.listEntriesByCustomer(shop.shopCode, customerId);
    }, [shop?.shopCode, customerId]) ?? [];

  const balance = useMemo(() => {
    let gave = 0;
    let got = 0;
    for (const e of entries) {
      if (e.type === 'gave') gave += e.amount;
      else got += e.amount;
    }
    return gave - got;
  }, [entries]);

  if (!shop) return null;

  if (customer === undefined) {
    return (
      <div className="min-h-screen w-full max-w-[430px] mx-auto px-lg py-lg bg-background">
        <Link to="/" className="inline-flex items-center gap-xs text-primary font-label text-label-lg">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          <span>{t.back}</span>
        </Link>
      </div>
    );
  }

  const handleOpenEditCustomer = () => {
    setEditName(customer.name);
    setEditPhone(customer.phone ?? '');
    setIsEditCustomerOpen(true);
  };

  const handleSaveCustomer = async (e: FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    await udhaarRepo.updateCustomer(customer.id, { name: editName, phone: editPhone });
    setIsEditCustomerOpen(false);
    showToast(t.entryUpdated);
    void triggerSync();
  };

  const handleConfirmDelete = async () => {
    if (!entryToDelete) return;
    await udhaarRepo.softDeleteEntry(entryToDelete.id);
    setEntryToDelete(null);
    showToast(t.entryDeleted);
    void triggerSync();
  };

  const handleConfirmDeleteCustomer = async () => {
    await udhaarRepo.softDeleteCustomer(shop.shopCode, customer.id);
    setConfirmDeleteCustomer(false);
    setIsEditCustomerOpen(false);
    showToast(t.customerDeleted);
    void triggerSync();
    navigate('/', { replace: true });
  };

  const handleWhatsAppRemind = () => {
    const url = buildWhatsAppReminderUrl(
      shop.shopName,
      customer.name,
      balance,
      customer.phone,
      language,
    );
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto flex flex-col pb-[100px] bg-background">
      <header className="px-lg pt-lg pb-md flex items-center justify-between gap-sm bg-background sticky top-0 z-10 border-b border-outline-variant">
        <div className="flex items-center gap-sm min-w-0">
          <Link
            to="/"
            aria-label={t.back}
            className="inline-flex items-center justify-center w-[48px] h-[48px] -ml-sm rounded-full text-on-surface hover:bg-surface-container-low shrink-0"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              arrow_back
            </span>
          </Link>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {customer.name}
            </h1>
            {customer.phone && (
              <p className="font-label text-label-sm text-on-surface-variant">{customer.phone}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenEditCustomer}
          aria-label={t.editCustomer}
          className="inline-flex items-center justify-center w-[48px] h-[48px] rounded-full text-on-surface-variant hover:bg-surface-container-low shrink-0"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            edit
          </span>
        </button>
      </header>

      <main className="px-lg pt-lg flex flex-col gap-lg">
        {/* Balance Card */}
        <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-on-surface-variant">
              {balance > 0 ? t.dueLabel : balance < 0 ? t.advanceLabel : t.settled}
            </span>
            <span
              className={`font-display text-display-sm tabular-nums ${
                balance > 0 ? 'text-expense' : 'text-sales'
              }`}
            >
              {formatINR(Math.abs(balance))}
            </span>
          </div>

          {balance > 0 && (
            <button
              type="button"
              onClick={handleWhatsAppRemind}
              className="w-full min-h-[48px] px-md rounded-md bg-sales text-on-sales font-label text-label-lg inline-flex items-center justify-center gap-sm hover:opacity-95"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                share
              </span>
              <span>{t.remindWhatsApp}</span>
            </button>
          )}
        </section>

        {/* Entries List */}
        {entries.length === 0 ? (
          <div className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant text-center">
            <p className="font-body text-body-md text-on-surface-variant">{t.noEntriesYet}</p>
          </div>
        ) : (
          <section className="flex flex-col gap-sm">
            {entries.map((entry) => {
              const isGave = entry.type === 'gave';
              return (
                <div
                  key={entry.id}
                  className="p-md rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-md"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEntry(entry);
                      setSheetOpen(true);
                    }}
                    className="flex-1 text-left min-w-0"
                  >
                    <p className="font-title text-title-md text-on-surface truncate">
                      {entry.note || (isGave ? t.gaveUdhaar : t.gotPayment)}
                    </p>
                    <p className="font-label text-label-sm text-on-surface-variant">
                      {formatDisplayDate(entry.entryDate)} · {formatTimeFromISO(entry.createdAt)}
                    </p>
                  </button>

                  <div className="flex items-center gap-sm shrink-0">
                    <span
                      className={`font-title text-title-md tabular-nums ${
                        isGave ? 'text-expense' : 'text-sales'
                      }`}
                    >
                      {isGave ? '+' : '-'}
                      {formatINR(entry.amount)}
                    </span>
                    <button
                      type="button"
                      aria-label={t.delete}
                      onClick={() => setEntryToDelete(entry)}
                      className="w-[40px] h-[40px] rounded-full text-on-surface-variant hover:bg-error-container hover:text-error inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        delete
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      {/* Fixed Bottom Gave / Got Action Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] p-lg bg-surface-container-lowest border-t border-outline-variant grid grid-cols-2 gap-md z-20">
        <button
          type="button"
          onClick={() => {
            setEditingEntry(null);
            setSheetType('gave');
            setSheetOpen(true);
          }}
          className="min-h-[52px] px-md rounded-md bg-expense text-on-expense font-label text-label-lg inline-flex items-center justify-center gap-xs"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span>{t.gaveUdhaar}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setEditingEntry(null);
            setSheetType('got');
            setSheetOpen(true);
          }}
          className="min-h-[52px] px-md rounded-md bg-sales text-on-sales font-label text-label-lg inline-flex items-center justify-center gap-xs"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            add
          </span>
          <span>{t.gotPayment}</span>
        </button>
      </div>

      <QuickUdhaarSheet
        open={sheetOpen}
        onClose={() => {
          setSheetOpen(false);
          setEditingEntry(null);
        }}
        customers={[customer]}
        preselectedCustomer={customer}
        initialType={sheetType}
        editingEntry={editingEntry}
      />

      <BottomSheet
        open={isEditCustomerOpen}
        onClose={() => setIsEditCustomerOpen(false)}
        title={t.editCustomer}
      >
        <form className="flex flex-col gap-lg" onSubmit={handleSaveCustomer}>
          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">{t.customerNameLabel}</span>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
              className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">{t.customerPhoneLabel}</span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="w-full min-h-[52px] rounded-md bg-primary text-on-primary font-label text-label-lg"
          >
            {t.save}
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteCustomer(true)}
            className="w-full min-h-[48px] rounded-md bg-error-container text-on-error-container font-label text-label-lg"
          >
            {t.deleteCustomer}
          </button>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(entryToDelete)}
        title={t.deleteEntryTitle}
        message={t.deleteEntryMsg}
        confirmLabel={t.deleteEntryConfirm}
        destructive
        onCancel={() => setEntryToDelete(null)}
        onConfirm={handleConfirmDelete}
      />

      <ConfirmDialog
        open={confirmDeleteCustomer}
        title={t.deleteCustomerTitle}
        message={t.deleteCustomerMsg}
        confirmLabel={t.deleteCustomer}
        destructive
        onCancel={() => setConfirmDeleteCustomer(false)}
        onConfirm={handleConfirmDeleteCustomer}
      />
    </div>
  );
}
