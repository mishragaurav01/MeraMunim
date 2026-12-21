import { useState } from 'react';
import type { ShopSettings } from '../../db/schema';
import { CreateShopScreen } from './CreateShopScreen';
import { RestoreShopScreen } from './RestoreShopScreen';
import { ShopCreatedScreen } from './ShopCreatedScreen';
import { WelcomeScreen } from './WelcomeScreen';

type OnboardingStep = 'welcome' | 'create' | 'created' | 'restore';

export function OnboardingFlow({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState<OnboardingStep>('welcome');
  const [createdShop, setCreatedShop] = useState<ShopSettings | null>(null);

  if (step === 'create') {
    return (
      <CreateShopScreen
        onBack={() => setStep('welcome')}
        onCreated={(shop) => {
          setCreatedShop(shop);
          setStep('created');
        }}
      />
    );
  }

  if (step === 'created' && createdShop) {
    return <ShopCreatedScreen shop={createdShop} onContinue={onComplete} />;
  }

  if (step === 'restore') {
    return <RestoreShopScreen onBack={() => setStep('welcome')} onRestored={onComplete} />;
  }

  return (
    <WelcomeScreen
      onCreateNew={() => setStep('create')}
      onRestoreExisting={() => setStep('restore')}
    />
  );
}
