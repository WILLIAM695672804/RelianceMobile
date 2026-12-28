import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@/core/api';

import { confirmPayment, fetchPayment } from '../api/paymentsApi';
import { isPaymentPending } from '../schemas/paymentSchemas';
import { walletKeys } from './walletKeys';

/** Le serveur ne relit l'état chez l'opérateur que toutes les onze secondes. */
const POLL_INTERVAL = 5000;

/** Paiement, suivi jusqu'à son état définitif ; un retrait attend l'administration, sans suivi. */
export function usePayment(id: string) {
  const api = useApiClient();
  return useQuery({
    queryKey: walletKeys.payment(id),
    queryFn: () => fetchPayment(api, id),
    refetchInterval: ({ state }) =>
      state.data && isPaymentPending(state.data.status) && state.data.payer_id
        ? POLL_INTERVAL
        : false,
  });
}

export function useConfirmPayment(id: string) {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => confirmPayment(api, id),
    // La confirmation crédite le portefeuille : solde et mouvements sont rechargés.
    onSettled: () => queryClient.invalidateQueries({ queryKey: walletKeys.all }),
  });
}
