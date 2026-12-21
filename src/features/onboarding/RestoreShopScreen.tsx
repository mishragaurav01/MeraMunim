import { useState, type FormEvent } from 'react';
import { syncService } from '../../services/sync.service';
import { hashPin, normalizeShopCode } from '../../utils/crypto';

interface RestoreShopScreenProps {
  onBack: () => void;
  onRestored: () => void;
}

export function RestoreShopScreen({ onBack, onRestored }: RestoreShopScreenProps) {
  const [shopCode, setShopCode] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const normalized = normalizeShopCode(shopCode);
    if (!normalized) {
      setError('Please enter your Shop Code.');
      return;
    }
    if (!/^\d{4}$/.test(pin)) {
      setError('Please enter your 4-digit PIN.');
      return;
    }
    if (!navigator.onLine) {
      setError('Internet connection is required to restore your shop from the cloud.');
      return;
    }

    setIsLoading(true);
    try {
      const pinHash = await hashPin(pin, normalized);
      await syncService.restoreShopFromCloud(normalized, pinHash);
      onRestored();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to restore shop. Please try again.');
    } finally {
      setIsLoading(false);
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
          <h1 className="font-headline text-headline-lg text-on-surface">Restore Existing Shop</h1>
        </header>

        <p className="font-body text-body-md text-on-surface-variant mb-2xl">
          Enter your Shop Code and 4-digit PIN to bring back all your saved sales and expenses.
        </p>

        <form id="restore-shop-form" className="flex flex-col gap-xl" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-xs w-full">
            <span className="font-label text-label-md text-on-surface">Shop Code *</span>
            <input
              type="text"
              value={shopCode}
              onChange={(e) => setShopCode(e.target.value.toUpperCase())}
              placeholder="e.g., SL-7K9P-42M"
              required
              className="w-full min-h-[52px] px-lg py-md rounded-md bg-surface-container-lowest border border-outline-variant font-mono text-mono-lg text-on-surface uppercase placeholder:text-outline focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
            />
          </label>

          <div className="flex flex-col gap-xs w-full">
            <label htmlFor="restore-pin" className="font-label text-label-md text-on-surface">
              4-Digit PIN *
            </label>
            <div className="relative flex items-center">
              <input
                id="restore-pin"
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
          form="restore-shop-form"
          disabled={isLoading}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:opacity-95 disabled:opacity-60"
        >
          {isLoading ? 'Restoring Shop...' : 'Restore Shop'}
        </button>
      </footer>
    </div>
  );
}
