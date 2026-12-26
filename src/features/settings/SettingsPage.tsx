import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useApp, useT } from '../../app/providers/AppProvider';
import { BottomSheet } from '../../components/shared/BottomSheet';
import { ConfirmDialog } from '../../components/shared/ConfirmDialog';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';
import { shopRepo } from '../../db/repositories/shop.repo';
import {
  applyBackupRestore,
  createBackupPayload,
  downloadBackupFile,
  parseAndValidateBackup,
  shareBackupFile,
  type ShopLensBackup,
} from '../../services/backup.service';

export function SettingsPage() {
  const { shop, language, setLanguage, syncState, pendingCount, triggerSync, showToast } = useApp();
  const t = useT();
  const [copied, setCopied] = useState(false);

  // Edit shop details state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editShopName, setEditShopName] = useState('');
  const [editOwnerName, setEditOwnerName] = useState('');
  const [isSavingShop, setIsSavingShop] = useState(false);

  // Backup restore state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ShopLensBackup | null>(null);

  if (!shop) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shop.shopCode);
      setCopied(true);
      showToast('Shop Code copied.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy Shop Code.', 'error');
    }
  };

  const handleWhatsAppShare = () => {
    const text = `ShopLens Shop Code for ${shop.shopName}: ${shop.shopCode}\nKeep this safe with your 4-digit PIN to restore your shop on any phone.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const openEditShop = () => {
    setEditShopName(shop.shopName);
    setEditOwnerName(shop.ownerName ?? '');
    setIsEditOpen(true);
  };

  const handleSaveShop = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = editShopName.trim();
    if (!trimmed) return;
    setIsSavingShop(true);
    try {
      await shopRepo.updateDetails(shop.id, {
        shopName: trimmed,
        ownerName: editOwnerName.trim() || undefined,
      });
      setIsEditOpen(false);
      showToast('Shop details updated.');
      void triggerSync();
    } catch {
      showToast('Could not update shop details.', 'error');
    } finally {
      setIsSavingShop(false);
    }
  };

  const handleExportJson = async () => {
    try {
      const backup = await createBackupPayload(shop);
      downloadBackupFile(backup);
      showToast('Backup file downloaded.');
    } catch {
      showToast('Could not export backup.', 'error');
    }
  };

  const handleShareBackup = async () => {
    try {
      const backup = await createBackupPayload(shop);
      const shared = await shareBackupFile(backup);
      if (!shared) {
        downloadBackupFile(backup);
        showToast('Backup downloaded (share not supported on this browser).', 'info');
      }
    } catch {
      showToast('Could not share backup.', 'error');
    }
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const validated = parseAndValidateBackup(text);
      setPendingRestore(validated);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Invalid backup file selected.',
        'error',
      );
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    try {
      await applyBackupRestore(pendingRestore);
      setPendingRestore(null);
      showToast('Backup restored successfully.');
      void triggerSync();
    } catch {
      showToast('Failed to restore backup.', 'error');
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto px-lg py-lg flex flex-col gap-xl bg-background">
      <header className="flex items-center gap-sm">
        <Link
          to="/"
          aria-label={t.back}
          className="inline-flex items-center justify-center w-[48px] h-[48px] -ml-sm rounded-full text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_back
          </span>
        </Link>
        <h1 className="font-headline text-headline-lg text-on-surface">{t.navSettings}</h1>
      </header>

      {/* Language Switch (Hindi / English) */}
      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
        <div>
          <h2 className="font-title text-title-md text-on-surface">{t.languageTitle}</h2>
          <p className="font-body text-body-md text-on-surface-variant">{t.languageDesc}</p>
        </div>
        <div className="grid grid-cols-2 gap-sm">
          <button
            type="button"
            aria-pressed={language === 'hi'}
            onClick={() => void setLanguage('hi')}
            className={`min-h-[48px] px-md rounded-md font-label text-label-lg ${
              language === 'hi'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
            }`}
          >
            हिन्दी (Hindi)
          </button>
          <button
            type="button"
            aria-pressed={language === 'en'}
            onClick={() => void setLanguage('en')}
            className={`min-h-[48px] px-md rounded-md font-label text-label-lg ${
              language === 'en'
                ? 'bg-primary text-on-primary'
                : 'bg-surface-container-lowest text-on-surface border border-outline-variant'
            }`}
          >
            English
          </button>
        </div>
      </section>

      {/* 1. Shop Details */}
      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-on-surface">Shop Details</h2>
          <button
            type="button"
            onClick={openEditShop}
            className="min-h-[40px] px-md rounded-md text-primary font-label text-label-lg hover:bg-primary-container/30"
          >
            Edit
          </button>
        </div>
        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-sm text-on-surface-variant">Shop Name</span>
          <span className="font-body text-body-lg text-on-surface">{shop.shopName}</span>
        </div>
        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-sm text-on-surface-variant">Owner Name</span>
          <span className="font-body text-body-lg text-on-surface">
            {shop.ownerName || 'Not set'}
          </span>
        </div>
      </section>

      {/* 2. Shop Code */}
      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Shop Code</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Use this code and your 4-digit PIN to restore your shop on another phone.
          </p>
        </div>
        <div className="p-md rounded-md bg-surface-container-low text-center border border-outline-variant">
          <span className="font-mono text-mono-lg text-on-surface select-all">{shop.shopCode}</span>
        </div>
        <div className="grid grid-cols-2 gap-sm">
          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[48px] px-md rounded-md bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg inline-flex items-center justify-center gap-xs"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="min-h-[48px] px-md rounded-md bg-sales text-on-sales font-label text-label-lg inline-flex items-center justify-center gap-xs"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              share
            </span>
            <span>WhatsApp</span>
          </button>
        </div>
      </section>

      {/* 3. Cloud Sync */}
      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-md text-on-surface">Cloud Sync</h2>
          <SyncStatusPill state={syncState} pendingCount={pendingCount} onClick={triggerSync} />
        </div>
        <p className="font-body text-body-md text-on-surface-variant">
          {shop.lastSyncedAt
            ? `Last synced: ${new Date(shop.lastSyncedAt).toLocaleString('en-IN')}`
            : 'Not synced to cloud yet'}
        </p>
        <button
          type="button"
          onClick={() => void triggerSync()}
          className="w-full min-h-[48px] px-lg rounded-md bg-primary text-on-primary font-label text-label-lg inline-flex items-center justify-center gap-sm"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            sync
          </span>
          <span>Sync Now</span>
        </button>
      </section>

      {/* 4. Backup & Restore */}
      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
        <div>
          <h2 className="font-title text-title-md text-on-surface">Backup &amp; Restore</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Clearing browser data can erase local records. Export a backup anytime for extra safety.
          </p>
        </div>
        <div className="flex flex-col gap-sm">
          <button
            type="button"
            onClick={() => void handleShareBackup()}
            className="w-full min-h-[48px] px-lg rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg flex items-center justify-between hover:bg-surface-container-low"
          >
            <span>Share Backup (WhatsApp / Drive)</span>
            <span className="material-symbols-outlined text-[20px] text-sales" aria-hidden="true">
              share
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="w-full min-h-[48px] px-lg rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg flex items-center justify-between hover:bg-surface-container-low"
          >
            <span>Export Backup (JSON)</span>
            <span
              className="material-symbols-outlined text-[20px] text-on-surface-variant"
              aria-hidden="true"
            >
              download
            </span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full min-h-[48px] px-lg rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg flex items-center justify-between hover:bg-surface-container-low"
          >
            <span>Restore from Backup File</span>
            <span
              className="material-symbols-outlined text-[20px] text-on-surface-variant"
              aria-hidden="true"
            >
              upload_file
            </span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleFileSelected}
          />
        </div>
      </section>

      {/* 5. App Information */}
      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-sm mb-lg">
        <h2 className="font-title text-title-md text-on-surface">App Information</h2>
        <div className="flex items-center justify-between py-xs">
          <span className="font-body text-body-md text-on-surface-variant">About ShopLens</span>
          <span className="font-label text-label-md text-on-surface">Version 1.1.0</span>
        </div>
        <div className="flex items-center justify-between py-xs border-t border-outline-variant">
          <span className="font-body text-body-md text-on-surface-variant">Data &amp; Privacy</span>
          <span className="font-label text-label-md text-primary">Stored locally first</span>
        </div>
      </section>

      <BottomSheet
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Shop Details"
      >
        <form className="flex flex-col gap-lg" onSubmit={handleSaveShop}>
          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">Shop Name *</span>
            <input
              type="text"
              value={editShopName}
              onChange={(e) => setEditShopName(e.target.value)}
              required
              className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">Owner Name (Optional)</span>
            <input
              type="text"
              value={editOwnerName}
              onChange={(e) => setEditOwnerName(e.target.value)}
              className="w-full min-h-[48px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface focus:border-primary focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={isSavingShop}
            className="w-full min-h-[52px] px-xl rounded-md bg-primary text-on-primary font-label text-label-lg"
          >
            {isSavingShop ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </BottomSheet>

      <ConfirmDialog
        open={Boolean(pendingRestore)}
        title="Restore backup?"
        message="Restoring a backup may replace the information currently saved on this phone. Make sure you have exported your current data before continuing."
        confirmLabel="Continue Restore"
        destructive
        onCancel={() => setPendingRestore(null)}
        onConfirm={handleConfirmRestore}
      />
    </div>
  );
}
