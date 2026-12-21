interface WelcomeScreenProps {
  onCreateNew: () => void;
  onRestoreExisting: () => void;
}

export function WelcomeScreen({ onCreateNew, onRestoreExisting }: WelcomeScreenProps) {
  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto px-xl py-3xl flex flex-col justify-between bg-background">
      <main className="flex-1 flex flex-col justify-center items-start gap-2xl py-2xl">
        <div className="w-[64px] h-[64px] rounded-lg bg-primary text-on-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            storefront
          </span>
        </div>

        <div className="flex flex-col gap-md">
          <h1 className="font-display text-display-lg text-on-surface">ShopLens</h1>
          <p className="font-headline text-headline-md text-primary">
            See your shop. Understand your business.
          </p>
          <p className="font-body text-body-lg text-on-surface-variant">
            Track daily cash and UPI sales, record shop expenses, and check how your shop is
            doing—even without internet.
          </p>
        </div>

        <div className="w-full p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
          <div className="flex items-center gap-md">
            <div className="w-[36px] h-[36px] rounded-full bg-sales-container text-sales flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                bolt
              </span>
            </div>
            <span className="font-body text-body-md text-on-surface">
              Record any sale in 3 seconds
            </span>
          </div>
          <div className="flex items-center gap-md">
            <div className="w-[36px] h-[36px] rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                cloud_off
              </span>
            </div>
            <span className="font-body text-body-md text-on-surface">
              Works offline and saves safely on your phone
            </span>
          </div>
        </div>
      </main>

      <footer className="flex flex-col gap-md pt-lg">
        <button
          type="button"
          onClick={onCreateNew}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Create New Shop
        </button>

        <button
          type="button"
          onClick={onRestoreExisting}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          I already have a Shop Code
        </button>
      </footer>
    </div>
  );
}
