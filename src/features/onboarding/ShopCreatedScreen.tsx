import { useState } from 'react';
import { useT } from '../../app/providers/AppProvider';
import type { ShopSettings } from '../../db/schema';

interface ShopCreatedScreenProps {
  shop: ShopSettings;
  onContinue: () => void;
}

export function ShopCreatedScreen({ shop, onContinue }: ShopCreatedScreenProps) {
  const t = useT();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shop.shopCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleWhatsAppShare = () => {
    const text = `MeraMunim Shop Code (${shop.shopName}): ${shop.shopCode}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto px-lg py-3xl flex flex-col justify-between bg-background">
      <main className="flex-1 flex flex-col justify-center gap-2xl">
        <div className="w-[64px] h-[64px] rounded-full bg-success-container text-success flex items-center justify-center">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            check_circle
          </span>
        </div>

        <div className="flex flex-col gap-sm">
          <h1 className="font-headline text-headline-lg text-on-surface">{t.shopReadyTitle}</h1>
          <p className="font-body text-body-md text-on-surface-variant">{t.shopReadyDesc}</p>
        </div>

        <div className="p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
          <span className="font-label text-label-sm text-on-surface-variant text-center">
            {t.yourShopCode}
          </span>
          <div className="p-md rounded-md bg-surface-container-low border border-outline-variant text-center">
            <span className="font-mono text-mono-lg text-on-surface select-all">
              {shop.shopCode}
            </span>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="w-full min-h-[48px] px-md rounded-md bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg inline-flex items-center justify-center gap-xs hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? t.copiedCode : t.copyCode}</span>
          </button>
        </div>
      </main>

      <footer className="flex flex-col gap-md pt-lg">
        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="w-full inline-flex items-center justify-center gap-sm min-h-[52px] px-xl py-md rounded-md bg-sales text-on-sales font-label text-label-lg hover:opacity-95"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            share
          </span>
          <span>{t.saveToWhatsApp}</span>
        </button>

        <button
          type="button"
          onClick={onContinue}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg hover:bg-surface-container-low"
        >
          {t.goToKhata}
        </button>
      </footer>
    </div>
  );
}
