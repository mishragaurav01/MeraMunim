import { useState, type FormEvent } from 'react';
import { shopRepo } from '../../db/repositories/shop.repo';
import type { ShopSettings } from '../../db/schema';
import { apiClient } from '../../lib/api';
import { generateShopCode, hashPin } from '../../utils/crypto';

interface CreateShopScreenProps {
  onBack: () => void;
  onCreated: (shop: ShopSettings) => void;
}

export function CreateShopScreen({ onBack, onCreated }: CreateShopScreenProps) {
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = shopName.trim();
    if (!trimmedName) {
      setError('Please enter your shop name.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('Please enter a 4-digit PIN (numbers only).');
      return;
    }

    setIsSubmitting(true);
    try {
      const shopCode = generateShopCode();
      const pinHash = await hashPin(pin, shopCode);
      const now = new Date().toISOString();

      const newShop: ShopSettings = {
        id: crypto.randomUUID(),
        shopCode,
        pinHash,
        shopName: trimmedName,
        ownerName: ownerName.trim() || undefined,
        currency: 'INR',
        createdAt: now,
        updatedAt: now,
      };

      await shopRepo.save(newShop);

      // Register in Neon in background if online; offline creation still succeeds seamlessly
      if (navigator.onLine) {
        apiClient.createShop(newShop).catch(() => {});
      }

      onCreated(newShop);
    } catch {
      setError('Could not save shop details. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto px-lg py-lg flex flex-col justify-between bg-background">
      <div>
        <header className="flex items-center gap-sm mb-2xl">
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="inline-flex items-center justify-center w-[48px] h-[48px] -ml-sm rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <h1 className="font-headline text-headline-lg text-on-surface">Create New Shop</h1>
        </header>

        <p className="font-body text-body-md text-on-surface-variant mb-2xl">
          Set up your shop in under a minute. Your information stays on your phone and backs up
          safely.
        </p>

        <form id="create-shop-form" className="flex flex-col gap-xl" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">Shop Name *</span>
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder="e.g., Mahalaxmi Garments"
              required
              className="w-full min-h-[52px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
            <span className="font-label text-label-sm text-on-surface-variant">
              Shown at the top of your dashboard
            </span>
          </label>

          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">Owner Name (Optional)</span>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g., Rajesh Sharma"
              className="w-full min-h-[52px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant text-body-lg text-on-surface placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-xs w-full">
            <label htmlFor="pin-input" className="font-label text-label-md text-on-surface">
              4-Digit PIN *
            </label>
            <div className="relative flex items-center">
              <input
                id="pin-input"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="w-full min-h-[52px] pl-lg pr-3xl py-md rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-lg text-on-surface tracking-widest placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-xs inline-flex items-center justify-center w-[48px] h-[48px] rounded-md text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  {showPin ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
            <span className="font-label text-label-sm text-on-surface-variant">
              Used to restore your shop on a new phone
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="p-md rounded-md bg-error-container text-on-error-container font-label text-label-md flex items-center gap-sm"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                error
              </span>
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>

      <footer className="pt-2xl pb-md">
        <button
          type="submit"
          form="create-shop-form"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:opacity-95 disabled:opacity-60"
        >
          {isSubmitting ? 'Creating Shop...' : 'Create Shop'}
        </button>
      </footer>
    </div>
  );
}
