import { useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';

import { CancelRequestContainer, missionsKeys } from '@/features/missions';
import { walletKeys } from '@/features/wallet';

/** Annulation d'une demande par le client. */
export function CancelRequestRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  return (
    <CancelRequestContainer
      requestId={id}
      onBack={() => router.back()}
      onDone={() => {
        void queryClient.invalidateQueries({ queryKey: missionsKeys.all });
        void queryClient.invalidateQueries({ queryKey: walletKeys.all });
        router.dismissTo({ pathname: '/requests/[id]', params: { id } });
      }}
    />
  );
}
