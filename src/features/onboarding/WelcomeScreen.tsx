import { useApp, useT } from '../../app/providers/AppProvider';

interface WelcomeScreenProps {
  onCreateNew: () => void;
  onRestoreExisting: () => void;
}

export function WelcomeScreen({ onCreateNew, onRestoreExisting }: WelcomeScreenProps) {
  const { language, setLanguage } = useApp();
  const t = useT();

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto px-xl py-2xl flex flex-col justify-between bg-background">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void setLanguage(language === 'hi' ? 'en' : 'hi')}
          className="min-h-[44px] px-md rounded-full bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-md"
        >
          {language === 'hi' ? 'English' : 'हिन्दी'}
        </button>
      </div>

      <main className="flex-1 flex flex-col justify-center items-start gap-2xl py-lg">
        <div className="w-[64px] h-[64px] rounded-lg bg-primary text-on-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-[32px]" aria-hidden="true">
            storefront
          </span>
        </div>

        <div className="flex flex-col gap-md">
          <h1 className="font-display text-display-lg text-on-surface">ShopLens</h1>
          <p className="font-headline text-headline-md text-primary">{t.tagline}</p>
          <p className="font-body text-body-lg text-on-surface-variant">{t.welcomeDesc}</p>
        </div>

        <div className="w-full p-lg rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-md">
          <div className="flex items-center gap-md">
            <div className="w-[36px] h-[36px] rounded-full bg-sales-container text-sales flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                bolt
              </span>
            </div>
            <span className="font-body text-body-md text-on-surface">{t.bullet1}</span>
          </div>
          <div className="flex items-center gap-md">
            <div className="w-[36px] h-[36px] rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                cloud_off
              </span>
            </div>
            <span className="font-body text-body-md text-on-surface">{t.bullet2}</span>
          </div>
        </div>
      </main>

      <footer className="flex flex-col gap-md pt-lg">
        <button
          type="button"
          onClick={onCreateNew}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-colors duration-state-change hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t.createNewShop}
        </button>

        <button
          type="button"
          onClick={onRestoreExisting}
          className="w-full inline-flex items-center justify-center min-h-[52px] px-xl py-md rounded-md bg-surface-container-lowest text-primary border border-outline-variant font-label text-label-lg transition-colors duration-state-change hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t.alreadyHaveCode}
        </button>
      </footer>
    </div>
  );
}
