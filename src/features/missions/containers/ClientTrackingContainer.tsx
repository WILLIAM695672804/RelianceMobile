import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';

import { holdForRequest, useHolds } from '@/features/wallet';
import { formatAmount, formatDistance } from '@/shared/format';
import { BackButton, EmptyState, QueryGate, Screen } from '@/shared/ui';

import {
  useClientMission,
  useJobSync,
  useJobTracking,
  useTechnicianPosition,
} from '../hooks/useMissions';
import { pointOf, useApproach } from '../hooks/useApproach';
import { useLiveTracking } from '../hooks/useLiveTracking';
import { JOB_TIMELINE, timelineIndexOf } from '../model/jobStatus';
import type { ClientMission } from '../schemas/missionSchemas';
import { TrackingView, type TrackingPhase } from '../ui/TrackingView';

type Translate = (key: string, options?: Record<string, unknown>) => string;

/**
 * Frise du suivi : les étapes de la mission, marquées faites, en cours ou à venir. Une mission
 * sans statut (proposition acceptée, travail non créé) est à sa première étape.
 */
export function trackingPhases(status: string | null, t: Translate): TrackingPhase[] {
  const current = status ? Math.max(0, timelineIndexOf(status)) : 0;
  return JOB_TIMELINE.map((step, index) => ({
    label: t(`missions:status.${step}`),
    detail: t(`missions:track.details.${step}`),
    state:
      status === 'completed' || index < current ? 'done' : index === current ? 'active' : 'todo',
  }));
}

/** Référence courte d'une demande (« #D9416DA5 »). */
export function shortReference(requestId: string): string {
  return `#${requestId.slice(0, 8).toUpperCase()}`;
}

export interface ClientTrackingContainerProps {
  /** Demande à suivre ; à défaut, la plus avancée. */
  requestId?: string;
  onBack: () => void;
  onChat: (technicianId: string, subject: string) => void;
  onOpenQuotes: (requestId: string) => void;
  onOpenQuality: (requestId: string, technicianId: string) => void;
  onOpenInvoice: (invoiceId: string) => void;
  onCancel: (requestId: string) => void;
}

/** Suivi client de l'intervention, synchronisé par le temps réel. */
export function ClientTrackingContainer(props: ClientTrackingContainerProps) {
  const { t } = useTranslation();
  const mission = useClientMission(props.requestId);
  const current = mission.data ?? null;
  const jobId = current?.job_id ?? null;
  const tracking = useJobTracking(jobId);
  const status = tracking.data?.status ?? current?.job_status ?? null;
  const enRoute = status === 'en_route';
  const holds = useHolds();
  const position = useTechnicianPosition(current?.request.id, enRoute);
  useJobSync(jobId);
  const destination = pointOf(current?.address);
  const technicianAt =
    current?.request.status === 'assigned' && status !== 'completed'
      ? pointOf(position.data)
      : null;
  const approach = useApproach(jobId, technicianAt, destination, enRoute);

  useLiveTracking(
    current?.request.id,
    status,
    current?.technician?.name ?? undefined,
    approach.route,
  );

  const actionFor = (data: ClientMission) => {
    const requestId = data.request.id;
    const settlement = data.settlement;
    if (settlement?.status === 'unpaid') {
      return {
        label: t('missions:track.payInvoice'),
        onPress: () => props.onOpenInvoice(settlement.invoice_id),
      };
    }
    if (status === 'completed') {
      return settlement?.status === 'paid'
        ? null
        : {
            label: t('missions:tracking.quality'),
            onPress: () => props.onOpenQuality(requestId, data.technician?.id ?? ''),
          };
    }
    // Un devis peut arriver avant même le déplacement.
    return data.proposal?.status === 'accepted' && !settlement
      ? {
          label: t(
            data.quote?.status === 'sent'
              ? 'missions:track.reviewQuote'
              : data.quote?.status === 'countered'
                ? 'missions:track.negotiating'
                : 'missions:tracking.quotes',
          ),
          onPress: () => props.onOpenQuotes(requestId),
        }
      : null;
  };

  const render = (data: ClientMission) => {
    const technician = data.technician;
    const settlement = data.settlement;
    const hold = holds.data ? holdForRequest(holds.data, data.request.id) : null;
    const held = settlement?.status === 'held' ? settlement.amount : (hold?.amount ?? null);
    const completed = status === 'completed';
    const price = data.proposal?.price ?? null;
    return (
      <TrackingView
        technician={{
          name: technician?.name ?? t('missions:track.unassigned'),
          photo: technician?.avatar,
          skill: data.request.category ?? data.request.title,
        }}
        reference={shortReference(data.request.id)}
        phases={trackingPhases(status, t)}
        eta={
          approach.route
            ? {
                minutes: approach.route.minutes,
                detail: t(
                  approach.route.fromOpenStreetMap
                    ? 'missions:track.remainingOsm'
                    : 'missions:track.remaining',
                  { distance: formatDistance(approach.route.kilometres) },
                ),
              }
            : null
        }
        note={
          approach.route || completed || status === 'arrived' || status === 'in_progress'
            ? null
            : (approach.summary ?? t('missions:track.noPosition'))
        }
        route={approach.path}
        technicianAt={technicianAt}
        destination={destination}
        escrow={
          held != null
            ? {
                amount: held,
                progress: completed ? 1 : 0,
                spent: t(completed ? 'missions:track.releasable' : 'missions:track.held'),
                remaining: formatAmount(held),
              }
            : null
        }
        price={
          held != null
            ? null
            : settlement?.status === 'paid'
              ? { title: t('missions:track.paid', { amount: formatAmount(settlement.amount) }) }
              : settlement
                ? {
                    title: t('missions:track.due', { amount: formatAmount(settlement.amount) }),
                    hint: t('missions:track.dueHint'),
                  }
                : price != null
                  ? {
                      title: t('missions:track.proposed', { amount: formatAmount(price) }),
                      hint: t('missions:track.proposedHint'),
                    }
                  : null
        }
        travel={
          data.travel
            ? t(`requests:detail.travel.${data.travel.status}`, {
                amount: formatAmount(data.travel.amount),
              })
            : null
        }
        onCancel={
          status === 'in_progress' || completed ? undefined : () => props.onCancel(data.request.id)
        }
        primaryAction={actionFor(data)}
        onBack={props.onBack}
        onChat={() => technician && props.onChat(technician.id, data.request.title)}
        onCall={
          technician?.phone ? () => void Linking.openURL(`tel:${technician.phone}`) : undefined
        }
      />
    );
  };

  return (
    <QueryGate queries={[mission]}>
      {() =>
        mission.data ? (
          render(mission.data)
        ) : (
          <Screen testID="suivi-vide">
            <BackButton onPress={props.onBack} />
            <EmptyState
              icon="clock"
              title={t('missions:tracking.none')}
              message={t('missions:tracking.noneHint')}
            />
          </Screen>
        )
      }
    </QueryGate>
  );
}
