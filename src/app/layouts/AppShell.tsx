import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useT } from '../providers/AppProvider';

// Archived for V2 simplicity: set to true to restore the "अन्य हिसाब" tab (Sales/Expenses/Reports)
const SHOW_OTHER_HISAB_TAB = false;

export function AppShell({ children }: { children: ReactNode }) {
  const t = useT();

  const navItems = [
    { to: '/', label: t.navUdhaar, icon: 'menu_book', end: true },
    ...(SHOW_OTHER_HISAB_TAB
      ? [{ to: '/hisab', label: t.navHisab, icon: 'calculate', end: false }]
      : []),
    { to: '/settings', label: t.navSettings, icon: 'settings', end: false },
  ] as const;

  return (
    <div className="min-h-screen w-full max-w-[430px] mx-auto flex flex-col pb-[88px] bg-background">
      {children}

      <nav
        aria-label="Main navigation"
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] bg-surface-container-lowest border-t border-outline-variant z-20"
      >
        <div className={`grid h-[72px] ${SHOW_OTHER_HISAB_TAB ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-xs min-h-[48px] transition-colors duration-state-change ${
                  isActive
                    ? 'text-primary font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className="material-symbols-outlined text-[24px]"
                    style={isActive ? { fontVariationSettings: "'FILL' 1" } : undefined}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span className="font-label text-label-sm">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
