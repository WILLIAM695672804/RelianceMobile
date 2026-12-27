import { useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';

import { useSession } from '@/core/session';
import { ClientQuoteContainer, RequestQuotesScreen } from '@/features/billing';
import { missionsKeys } from '@/features/missions';
import { walletKeys } from '@/features/wallet';

/**
 * Devis d'une demande : le client tranche sur le devis formel de la refonte ; le technicien
 * conserve l'éditeur de devis.
 */
export function QuotesRoute() {
  const { requestId } = useLocalSearchParams<{ requestId: string }>();
  const queryClient = useQueryClient();
  const role = useSession((state) => state.user?.role ?? null);
  if (role === 'client') {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <ClientQuoteContainer
          requestId={requestId}
          onBack={() => router.back()}
          onAccepted={() => {
            // Le suivi et le solde dépendent du montant désormais bloqué.
            void queryClient.invalidateQueries({ queryKey: missionsKeys.all });
            void queryClient.invalidateQueries({ queryKey: walletKeys.all });
            router.back();
          }}
          onCancelMission={() =>
            router.push({ pathname: '/requests/[id]/cancel', params: { id: requestId } })
          }
          onTopUp={() => router.push('/wallet/recharge')}
        />
      </>
    );
  }
  return (
    <RequestQuotesScreen
      requestId={requestId}
      onOpenInvoices={() => router.push('/invoices')}
      onBack={() => router.back()}
    />
  );
}
