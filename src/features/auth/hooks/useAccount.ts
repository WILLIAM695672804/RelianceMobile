import { useQuery } from '@tanstack/react-query';

import { useApiClient } from '@/core/api';

import { fetchAccount, fetchTwoFactorSetupRequired } from '../api/authApi';
import { authKeys } from './authKeys';

/** Compte complet de l'utilisateur connecté (`GET /auth/me`). */
export function useAccount() {
  const api = useApiClient();
  return useQuery({ queryKey: authKeys.account(), queryFn: () => fetchAccount(api) });
}

/** Vrai tant que le serveur refuse les opérations financières, faute de 2FA. */
export function useTwoFactorSetupRequired(): boolean {
  const api = useApiClient();
  const { data } = useQuery({
    queryKey: [...authKeys.account(), 'two-factor-setup'],
    queryFn: () => fetchTwoFactorSetupRequired(api),
  });
  return data ?? false;
}
