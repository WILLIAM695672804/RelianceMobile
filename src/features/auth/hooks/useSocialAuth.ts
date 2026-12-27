import { useMutation, useQuery } from '@tanstack/react-query';
import { Linking } from 'react-native';

import { useApiClient } from '@/core/api';

import {
  exchangeSocialCode,
  fetchSocialProviders,
  startSocialSignIn,
  type SocialExchangePayload,
} from '../api/socialApi';
import type { SocialAttemptStore } from '../model/socialAttempt';
import type { SocialProvider } from '../schemas/socialSchemas';
import { authKeys } from './authKeys';

/** Dépendances de la connexion sociale, fournies par l'application. */
export interface SocialAuthDeps {
  attempts: SocialAttemptStore;
  /** Schéma des liens profonds de cette version de l'application. */
  scheme: string;
}

/** Fournisseurs proposés par le serveur ; liste vide tant qu'elle est inconnue. */
export function useSocialProviders(enabled: boolean): readonly SocialProvider[] {
  const api = useApiClient();
  const { data } = useQuery({
    queryKey: authKeys.socialProviders(),
    queryFn: () => fetchSocialProviders(api),
    enabled,
  });
  return data ?? [];
}

/** Prépare la tentative, puis ouvre la page du fournisseur dans le navigateur. */
export function useStartSocial(deps: SocialAuthDeps | undefined) {
  const api = useApiClient();
  return useMutation({
    mutationFn: async ({ provider }: { provider: SocialProvider }) => {
      if (!deps) return;
      const { url, secret } = await startSocialSignIn(api, provider, deps.scheme);
      deps.attempts.save({ secret });
      await Linking.openURL(url);
    },
  });
}

/** Échange du code de retour ; l'ouverture de la session revient à l'appelant. */
export function useExchangeSocialCode() {
  const api = useApiClient();
  return useMutation({
    mutationFn: (payload: SocialExchangePayload) => exchangeSocialCode(api, payload),
  });
}
