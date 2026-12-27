import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { bindAppStateLifecycle, channels, useChannelEvent, useRealtime } from '@/core/realtime';
import { useSession, useSessionActions } from '@/core/session';
import { billingKeys, useQuotesSync } from '@/features/billing';
import { chatKeys } from '@/features/chat';
import { useKycStatusSync } from '@/features/kyc';
import { useNotificationsSync } from '@/features/notifications';
import { useWalletSync } from '@/features/wallet';
import { missionsKeys } from '@/features/missions';
import { requestsKeys } from '@/features/requests';
import { matchingKeys, useProposalsSync } from '@/features/matching';

/** Abonnements temps réel transverses et cycle de vie de la connexion. */
export function RealtimeBridge() {
  const realtime = useRealtime();
  const queryClient = useQueryClient();
  const { restore } = useSessionActions();
  const userId = useSession((state) => state.user?.id ?? null);

  useEffect(() => bindAppStateLifecycle({ service: realtime }), [realtime]);

  // Rôle promu ou refusé : relecture de /auth/me, qui réaiguille la navigation.
  useChannelEvent(userId ? channels.user(userId) : null, 'RoleUpgradeDecision', () => {
    void restore();
  });

  // Décision sur un justificatif : relecture des documents, même hors de l'écran KYC.
  useKycStatusSync();

  // Propositions reçues, acceptées ou refusées : relecture des propositions et des demandes.
  useProposalsSync();

  // Devis reçu ou facture émise : relecture de la facturation.
  useQuotesSync();

  // Notification reçue : relecture de la liste et du compteur.
  useNotificationsSync();

  // Une notification annonce toujours un changement (message, devis, mission) : l'écran ouvert le suit.
  useChannelEvent(userId ? channels.notifications(userId) : null, 'NotificationCreated', () => {
    for (const { all } of [chatKeys, missionsKeys, matchingKeys, requestsKeys, billingKeys]) {
      void queryClient.invalidateQueries({ queryKey: all });
    }
  });

  // Solde, gels et règlements : relecture du portefeuille.
  useWalletSync();

  return null;
}
