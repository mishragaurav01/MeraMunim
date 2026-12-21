import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../app/providers/AppProvider';
import { SyncStatusPill } from '../../components/shared/SyncStatusPill';

export function SettingsPage() {
  const { shop, syncState, pendingCount, triggerSync, showToast } = useApp();
  const [copied, setCopied] = useState(false);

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

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto px-lg py-lg flex flex-col gap-xl bg-background">
      <header className="flex items-center gap-sm">
        <Link
          to="/"
          aria-label="Back to Dashboard"
          className="inline-flex items-center justify-center w-[48px] h-[48px] -ml-sm rounded-full text-on-surface hover:bg-surface-container-low"
        >
          <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
            arrow_back
          </span>
        </Link>
        <h1 className="font-headline text-headline-lg text-on-surface">Settings</h1>
      </header>

      <section className="p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
        <h2 className="font-title text-title-md text-on-surface">Shop Details</h2>
        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-sm text-on-surface-variant">Shop Name</span>
          <span className="font-body text-body-lg text-on-surface">{shop.shopName}</span>
        </div>
        {shop.ownerName && (
          <div className="flex flex-col gap-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Owner Name</span>
            <span className="font-body text-body-lg text-on-surface">{shop.ownerName}</span>
          </div>
        )}
      </section>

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
    </div>
  );
}
