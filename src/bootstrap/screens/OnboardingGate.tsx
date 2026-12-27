import { useState, type ReactNode } from 'react';

import { OnboardingView, type OnboardingFlag } from '@/features/auth';

export interface OnboardingGateProps {
  flag: OnboardingFlag;
  children: ReactNode;
}

/**
 * Interpose le fil d'accueil devant l'espace invité, au premier lancement seulement ;
 * il mène à la connexion.
 */
export function OnboardingGate({ flag, children }: OnboardingGateProps) {
  const [done, setDone] = useState(() => flag.seen());

  const finish = () => {
    flag.markSeen();
    setDone(true);
  };

  if (done) return <>{children}</>;
  return <OnboardingView onFinish={finish} onSkip={finish} />;
}
