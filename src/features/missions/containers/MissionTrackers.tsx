import { useTranslation } from 'react-i18next';

import type { ActiveMission } from '@/features/matching';

import { pointOf, useApproach } from '../hooks/useApproach';
import { useLivePosition } from '../hooks/useLivePosition';
import { useJobSync, useTechnicianPosition } from '../hooks/useMissions';
import { isMissionLive, JOB_TIMELINE, timelineIndexOf } from '../model/jobStatus';
import type { ClientMission } from '../schemas/missionSchemas';
import { MissionTrackerCard } from '../ui/MissionTrackerCard';

const stepOf = (status: string) => Math.max(0, timelineIndexOf(status)) + 1;

/** Suivi miniature de l'accueil client. */
export function ClientMissionTracker({
  mission,
  onOpen,
  onChat,
}: {
  mission: ClientMission;
  onOpen: () => void;
  onChat: (technicianId: string) => void;
}) {
  const { t } = useTranslation();
  const requestId = mission.request.id;
  const waiting = mission.request.status === 'quoted';
  const status = mission.job_status ?? 'pending';
  const enRoute = !waiting && status === 'en_route';
  const position = useTechnicianPosition(requestId, enRoute);
  useJobSync(mission.job_id ?? null);
  const destination = pointOf(mission.address);
  // Une position n'a de sens que pour un technicien engagé et attendu.
  const technicianAt = !waiting && status !== 'completed' ? pointOf(position.data) : null;
  const approach = useApproach(mission.job_id ?? null, technicianAt, destination, enRoute);
  const technician = mission.technician;

  return (
    <MissionTrackerCard
      person={technician?.name ?? t('missions:track.unassigned')}
      photo={technician?.avatar}
      title={mission.request.title}
      status={
        waiting
          ? t('missions:tracker.awaiting')
          : status === 'completed'
            ? t('missions:track.details.completed')
            : status === 'pending'
              ? t('missions:track.details.pending')
              : t(`missions:status.${status}`)
      }
      detail={approach.summary}
      step={waiting ? 0 : stepOf(status)}
      stepCount={JOB_TIMELINE.length}
      technicianAt={technicianAt}
      destination={destination}
      route={approach.path}
      onOpen={onOpen}
      onChat={technician ? () => onChat(technician.id) : undefined}
    />
  );
}

/** Suivi miniature de l'accueil technicien ; la position y est transmise comme dans le cockpit. */
export function TechMissionTracker({
  mission,
  onOpen,
}: {
  mission: ActiveMission;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const status = mission.job?.status ?? 'pending';
  const jobId = mission.job?.id ?? null;
  useJobSync(jobId);
  const live = useLivePosition(isMissionLive(status));
  const destination = pointOf(mission.address);
  const approach = useApproach(jobId, live.position, destination, status === 'en_route');
  const place = [mission.address?.address, mission.address?.city].filter(Boolean).join(', ');

  return (
    <MissionTrackerCard
      person={mission.client?.name ?? place}
      photo={mission.client?.avatar}
      title={mission.request.title}
      status={t(`missions:status.${status}`)}
      detail={approach.summary ?? place}
      step={stepOf(status)}
      stepCount={JOB_TIMELINE.length}
      technicianAt={live.position}
      destination={destination}
      route={approach.path}
      onOpen={onOpen}
    />
  );
}
