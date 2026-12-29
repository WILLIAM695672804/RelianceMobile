import { router } from 'expo-router';

import { KycContainer } from '@/features/kyc';
import { useMyTechnicianSkills } from '@/features/profile';

/** Justificatifs d'identité ; l'installation ne suit que pour un technicien sans compétence déclarée. */
export function KycRoute() {
  const skills = useMyTechnicianSkills();
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/technicien'));
  return (
    <KycContainer
      onBack={leave}
      onDone={() => (skills.data?.length === 0 ? router.push('/setup') : leave())}
    />
  );
}
