import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './app/layouts/AppShell';
import { AppProvider, useApp } from './app/providers/AppProvider';
import { ExpensesPage } from './features/expenses/ExpensesPage';
import { OtherHisabPage } from './features/hisab/OtherHisabPage';
import { OnboardingFlow } from './features/onboarding/OnboardingFlow';
import { ReportsPage } from './features/reports/ReportsPage';
import { SalesPage } from './features/sales/SalesPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { CustomerLedgerPage } from './features/udhaar/CustomerLedgerPage';
import { UdhaarHomePage } from './features/udhaar/UdhaarHomePage';

function AppRoutes() {
  const { shop } = useApp();
  const [inOnboarding, setInOnboarding] = useState(false);

  if (shop === undefined) {
    return (
      <div className="min-h-screen w-full max-w-[430px] mx-auto flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-md text-on-surface-variant">
          <span className="material-symbols-outlined text-[32px] text-primary animate-spin">
            sync
          </span>
          <span className="font-label text-label-md">MeraMunim...</span>
        </div>
      </div>
    );
  }

  if (shop === null || inOnboarding) {
    if (shop === null && !inOnboarding) {
      setInOnboarding(true);
    }
    return <OnboardingFlow onComplete={() => setInOnboarding(false)} />;
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <AppShell>
            <UdhaarHomePage />
          </AppShell>
        }
      />
      <Route path="/udhaar/:customerId" element={<CustomerLedgerPage />} />
      <Route
        path="/hisab"
        element={
          <AppShell>
            <OtherHisabPage />
          </AppShell>
        }
      />
      <Route
        path="/sales"
        element={
          <AppShell>
            <SalesPage />
          </AppShell>
        }
      />
      <Route
        path="/expenses"
        element={
          <AppShell>
            <ExpensesPage />
          </AppShell>
        }
      />
      <Route
        path="/reports"
        element={
          <AppShell>
            <ReportsPage />
          </AppShell>
        }
      />
      <Route
        path="/settings"
        element={
          <AppShell>
            <SettingsPage />
          </AppShell>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
