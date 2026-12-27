import { router, useLocalSearchParams } from 'expo-router';

import { IncomingRequestContainer } from '@/features/matching';

/** Détail d'une demande reçue par le technicien. */
export default function IncomingRequestRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <IncomingRequestContainer
      proposalId={id}
      onBack={() => (router.canGoBack() ? router.back() : router.replace('/technicien'))}
      onAccepted={() => router.replace('/technicien/mission')}
    />
  );
}
