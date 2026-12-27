import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import { useStorageUrl } from '@/core/api';
import { describeError, normalizeError } from '@/core/errors';
import { useTechnicianIdentity } from '@/features/profile';
import { distanceBetween, formatDate, formatDistance } from '@/shared/format';
import { useNow } from '@/shared/hooks';
import { BackButton, EmptyState, QueryGate, Screen, useToast, type GeoPoint } from '@/shared/ui';

import { useAcceptProposal, useReceivedProposals, useRefuseProposal } from '../hooks/useProposals';
import { isActionable } from '../model/proposalExpiry';
import type { ReceivedProposal } from '../schemas/matchingSchemas';
import { IncomingRequestView, type IncomingRequestDetail } from '../ui/IncomingRequestView';
import { toRadarProposal } from './RadarContainer';

const CLOCK_INTERVAL_MS = 30_000;

/** Itinéraire dans l'application de cartographie du téléphone (lien universel). */
export const directionsUrl = ({ latitude, longitude }: GeoPoint): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

export function toIncomingDetail(
  proposal: ReceivedProposal,
  now: number,
  options: {
    fallback: string;
    /** Centre de la zone d'intervention du technicien. */
    origin: GeoPoint | null;
    storageUrl: (path: string) => string;
  },
): IncomingRequestDetail {
  const summary = toRadarProposal(proposal, now, { fallback: options.fallback });
  const request = proposal.request;
  const address = request?.address;
  return {
    id: proposal.id,
    title: summary.title,
    category: summary.category || null,
    description: request?.description?.trim() || null,
    clientName: request?.client?.name ?? null,
    clientPhoto: request?.client?.avatar_url,
    message: proposal.message?.trim() || null,
    price: proposal.price,
    travelFee: proposal.travel_fee ?? null,
    place:
      [...new Set([address?.address, address?.city].filter((part) => Boolean(part)))].join(', ') ||
      null,
    coordinates: summary.coordinates,
    distance:
      options.origin && summary.coordinates
        ? formatDistance(distanceBetween(options.origin, summary.coordinates))
        : null,
    receivedAt: proposal.created_at ? formatDate(proposal.created_at) : null,
    expiresIn: summary.expiresIn,
    photos: (request?.photos ?? []).map(options.storageUrl),
  };
}

export interface IncomingRequestContainerProps {
  proposalId: string;
  onBack: () => void;
  /** Proposition acceptée : ouverture de la mission. */
  onAccepted: () => void;
}

/** Détail d'une demande reçue, avec acceptation ou refus. */
export function IncomingRequestContainer({
  proposalId,
  onBack,
  onAccepted,
}: IncomingRequestContainerProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const now = useNow(CLOCK_INTERVAL_MS);
  const proposals = useReceivedProposals();
  const identity = useTechnicianIdentity();
  const storageUrl = useStorageUrl();
  const accept = useAcceptProposal();
  const refuse = useRefuseProposal();
  const [responding, setResponding] = useState<'accept' | 'refuse' | null>(null);

  const decide = async (decision: 'accept' | 'refuse') => {
    setResponding(decision);
    try {
      await (decision === 'accept' ? accept : refuse).mutateAsync(proposalId);
      toast.show({
        kind: 'success',
        title: t(decision === 'accept' ? 'matching:radar.accepted' : 'matching:radar.refused'),
      });
      if (decision === 'accept') onAccepted();
      else onBack();
    } catch (error) {
      toast.show({ kind: 'error', title: describeError(normalizeError(error), t) });
      setResponding(null);
    }
  };

  return (
    <QueryGate queries={[proposals]}>
      {() => {
        const proposal = proposals.data?.find((item) => item.id === proposalId);
        // Pendant la réponse, la liste se recharge : la demande reste affichée.
        if (!proposal || (!isActionable(proposal, now) && responding === null)) {
          return (
            <Screen testID="demande-indisponible">
              <BackButton onPress={onBack} />
              <EmptyState
                icon="clock"
                tone="neutral"
                title={t('matching:incoming.goneTitle')}
                message={t('matching:incoming.goneBody')}
                actionLabel={t('matching:incoming.goneAction')}
                onAction={onBack}
              />
            </Screen>
          );
        }
        const zone = identity.data?.service_perimeter;
        const detail = toIncomingDetail(proposal, now, {
          fallback: t('matching:radar.fallbackTitle'),
          origin:
            zone?.latitude != null && zone.longitude != null
              ? { latitude: zone.latitude, longitude: zone.longitude }
              : null,
          storageUrl,
        });
        const point = detail.coordinates;
        return (
          <IncomingRequestView
            request={detail}
            responding={responding}
            onAccept={() => void decide('accept')}
            onRefuse={() => void decide('refuse')}
            onDirections={point ? () => void Linking.openURL(directionsUrl(point)) : undefined}
            onBack={onBack}
          />
        );
      }}
    </QueryGate>
  );
}
