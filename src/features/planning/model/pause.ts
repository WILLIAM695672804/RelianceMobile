import type { ExceptionPayload, ScheduleException } from '../schemas/planningSchemas';

/** Motif enregistré : il distingue la pause d'un congé, quelle que soit la langue. */
export const PAUSE_REASON = 'Pause de 2 h';
const PAUSE_MS = 2 * 60 * 60 * 1000;

const pad = (value: number) => String(value).padStart(2, '0');

/** Horodatage local sans fuseau, convention du planning côté serveur. */
const localStamp = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T` +
  `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;

export function pausePayload(now: Date): ExceptionPayload {
  return {
    startTs: localStamp(now),
    endTs: localStamp(new Date(now.getTime() + PAUSE_MS)),
    reason: PAUSE_REASON,
  };
}

/** Pause en cours et son échéance, ou `null`. */
export function currentPause(
  exceptions: readonly ScheduleException[],
  now: Date,
): { id: string; until: string } | null {
  const stamp = localStamp(now);
  const local = (value: string) => value.slice(0, 19).replace(' ', 'T');
  const found = exceptions.find(
    (item) =>
      item.reason === PAUSE_REASON &&
      item.end_ts != null &&
      item.start_ts != null &&
      local(item.end_ts) > stamp &&
      // Tolérance : l'horloge du téléphone peut être corrigée après la saisie.
      local(item.start_ts).slice(0, 10) <= stamp.slice(0, 10),
  );
  return found ? { id: found.id, until: local(found.end_ts!).slice(11, 16) } : null;
}
