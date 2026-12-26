import { useEffect, useState, type ReactNode } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function BottomSheet({
  open,
  onClose,
  title,
  subtitle,
  headerAction,
  footer,
  children,
}: BottomSheetProps) {
  const [maxHeightPx, setMaxHeightPx] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;

    const updateHeight = () => {
      setMaxHeightPx(Math.floor(vv.height * 0.96));
    };

    updateHeight();
    vv.addEventListener('resize', updateHeight);
    return () => {
      vv.removeEventListener('resize', updateHeight);
      setMaxHeightPx(null);
    };
  }, [open]);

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
        style={maxHeightPx ? { maxHeight: `${maxHeightPx}px` } : undefined}
        className="w-full max-w-[430px] mx-auto max-h-[94dvh] bg-surface-container-lowest rounded-t-xl flex flex-col border-t border-outline-variant overflow-hidden"
      >
        {/* Pinned Header */}
        <div className="px-lg pt-sm pb-xs shrink-0 flex flex-col gap-xs border-b border-outline-variant/60">
          <div className="w-[36px] h-[4px] rounded-full bg-surface-container-high mx-auto" />
          <header className="flex items-center justify-between gap-sm">
            <div className="min-w-0">
              <h2 className="font-title text-title-lg text-on-surface truncate">{title}</h2>
              {subtitle && (
                <p className="font-label text-label-sm text-on-surface-variant">{subtitle}</p>
              )}
            </div>
            <div className="flex items-center gap-xs shrink-0">
              {headerAction}
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="inline-flex items-center justify-center w-[44px] h-[44px] -mr-xs rounded-full text-on-surface-variant hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </header>
        </div>

        {/* Scrollable Middle */}
        <div className="flex-1 min-h-0 overflow-y-auto px-lg py-md">{children}</div>

        {/* Pinned Footer (Always Visible Above Keyboard) */}
        {footer && (
          <div className="px-lg py-sm pb-md shrink-0 bg-surface-container-lowest border-t border-outline-variant">
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}
