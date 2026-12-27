import { useTranslation } from 'react-i18next';

import { describeError, normalizeError } from '@/core/errors';
import { stageOf, useCancelRequest, useRequest } from '@/features/requests';
import { BackButton, EmptyState, QueryGate, Screen, useToast } from '@/shared/ui';

import { useClientMission } from '../hooks/useMissions';
import { CancelView } from '../ui/CompletionViews';
import { shortReference } from './ClientTrackingContainer';

/** Motifs d'annulation du client, transmis au technicien. */
export const CLIENT_CANCEL_REASONS = ['price', 'delay', 'solved', 'other'] as const;
/** Le technicien s'est déplacé : son transport lui est dû. */
const TRAVELLED = ['en_route', 'arrived'];
/** Travaux engagés : le serveur refuse l'annulation, un litige prend le relais. */
const STARTED = ['in_progress', 'completed'];

export interface CancelRequestContainerProps {
  requestId: string;
  onBack: () => void;
  onDone: () => void;
}

/** Annulation d'une demande par le client, avec le détail de ce qui est rendu et de ce qui est dû. */
export function CancelRequestContainer({ requestId, onBack, onDone }: CancelRequestContainerProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const request = useRequest(requestId);
  const mission = useClientMission(requestId);
  const cancel = useCancelRequest();

  const confirm = async (reason: string) => {
    try {
      const { travelPaid } = await cancel.mutateAsync({
        requestId,
        reason: t(`missions:cancelView.reasons.${reason}`),
      });
      toast.show({
        kind: 'success',
        title: t(travelPaid ? 'missions:cancelView.doneTravel' : 'missions:cancelView.done'),
      });
      onDone();
    } catch (error) {
      toast.show({ kind: 'error', title: describeError(normalizeError(error), t) });
    }
  };

  return (
    <QueryGate queries={[request, mission]}>
      {() => {
        const status = mission.data?.job_status ?? null;
        if (status && STARTED.includes(status)) {
          return (
            <Screen testID="annulation-impossible">
              <BackButton onPress={onBack} />
              <EmptyState
                icon="shield"
                title={t('missions:cancelView.tooLateTitle')}
                message={t('missions:cancelView.tooLate')}
              />
            </Screen>
          );
        }
        const { travel, settlement } = request.data!;
        const blockedTravel = travel?.status === 'held' ? travel.amount : 0;
        const held = blockedTravel + (settlement?.status === 'held' ? settlement.amount : 0);
        const technician = mission.data?.technician?.name;
        return (
          <CancelView
            viewer="client"
            technician={{
              name: technician ?? request.data!.title,
              photo: mission.data?.technician?.avatar,
              detail: shortReference(requestId),
              statusLabel: t(
                status
                  ? `missions:status.${status}`
                  : `requests:stages.${stageOf(request.data!.status)}`,
              ),
            }}
            reasons={CLIENT_CANCEL_REASONS.map((key) => ({
              key,
              label: t(`missions:cancelView.reasons.${key}`),
            }))}
            refund={
              held > 0
                ? { held, fee: status && TRAVELLED.includes(status) ? blockedTravel : 0 }
                : null
            }
            submitting={cancel.isPending}
            onBack={onBack}
            onConfirm={(reason) => void confirm(reason)}
          />
        );
      }}
    </QueryGate>
  );
}
