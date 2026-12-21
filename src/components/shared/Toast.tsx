export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function ToastContainer({ toasts }: { toasts: ToastMessage[] }) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-lg left-1/2 -translate-x-1/2 w-[calc(100%-32px)] max-w-[398px] z-50 flex flex-col gap-sm pointer-events-none"
    >
      {toasts.map((toast) => {
        const style =
          toast.type === 'error'
            ? 'bg-error text-on-error'
            : toast.type === 'info'
              ? 'bg-inverse-surface text-inverse-on-surface'
              : 'bg-success text-on-success';
        const icon =
          toast.type === 'error' ? 'error' : toast.type === 'info' ? 'info' : 'check_circle';

        return (
          <div
            key={toast.id}
            className={`px-lg py-md rounded-md flex items-center gap-sm border border-black/10 pointer-events-auto ${style}`}
          >
            <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
              {icon}
            </span>
            <span className="font-label text-label-md">{toast.text}</span>
          </div>
        );
      })}
    </div>
  );
}
