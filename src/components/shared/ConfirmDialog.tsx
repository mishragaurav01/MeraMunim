interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  destructive = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-lg bg-on-surface/45"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-[360px] p-xl rounded-lg bg-surface-container-lowest border border-outline-variant flex flex-col gap-lg"
      >
        <div className="flex flex-col gap-sm">
          <h2 id="confirm-title" className="font-title text-title-lg text-on-surface">
            {title}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">{message}</p>
        </div>

        <div className="grid grid-cols-2 gap-sm">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] px-md rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[48px] px-md rounded-md font-label text-label-lg ${
              destructive
                ? 'bg-error text-on-error hover:opacity-95'
                : 'bg-primary text-on-primary hover:opacity-95'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
