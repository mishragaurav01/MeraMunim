import { useEffect, type ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function BottomSheet({ open, onClose, title, subtitle, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col justify-end bg-on-surface/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-[430px] mx-auto max-h-[92vh] overflow-y-auto bg-surface-container-lowest rounded-t-xl px-lg pt-md pb-2xl flex flex-col gap-lg border-t border-outline-variant"
      >
        <div className="w-[40px] h-[4px] rounded-full bg-surface-container-high mx-auto shrink-0" />

        <header className="flex items-center justify-between gap-md">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
            {subtitle && (
              <p className="font-label text-label-md text-on-surface-variant">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="inline-flex items-center justify-center w-[48px] h-[48px] -mr-sm rounded-full text-on-surface-variant hover:bg-surface-container-low"
          >
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {children}
      </section>
    </div>
  );
}
