import type { SyncVisualState } from '../../app/providers/AppProvider';

interface SyncStatusPillProps {
  state: SyncVisualState;
  pendingCount: number;
  onClick?: () => void;
}

export function SyncStatusPill({ state, pendingCount, onClick }: SyncStatusPillProps) {
  const config: Record<
    SyncVisualState,
    { icon: string; label: string; classes: string }
  > = {
    synced: {
      icon: 'cloud_done',
      label: 'Synced ✓',
      classes: 'bg-success-container text-on-success-container',
    },
    offline: {
      icon: 'cloud_off',
      label: 'Offline · Saved on phone',
      classes: 'bg-offline-container text-on-offline-container',
    },
    pending: {
      icon: 'schedule',
      label: `${pendingCount} waiting to sync`,
      classes: 'bg-warning-container text-on-warning-container',
    },
    syncing: {
      icon: 'sync',
      label: 'Syncing...',
      classes: 'bg-primary-container text-on-primary-container',
    },
    error: {
      icon: 'error_outline',
      label: 'Sync failed · Tap to retry',
      classes: 'bg-error-container text-on-error-container',
    },
  };

  const current = config[state];

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-xs px-md py-xs rounded-full font-label text-label-sm transition-colors duration-state-change ${current.classes}`}
    >
      <span
        className={`material-symbols-outlined text-[14px] ${state === 'syncing' ? 'animate-spin' : ''}`}
        aria-hidden="true"
      >
        {current.icon}
      </span>
      <span>{current.label}</span>
    </button>
  );
}
