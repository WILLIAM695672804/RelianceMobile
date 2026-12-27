import { isHoldActive, type Hold } from '../schemas/holdSchemas';

/**
 * Gel garantissant une demande, désigné par le serveur (`request_id`). Un serveur ancien ne le précise
 * pas : le gel n'est alors retenu que s'il est seul, pour ne jamais verser les fonds d'une autre mission.
 */
export function holdForRequest(holds: readonly Hold[], requestId: string): Hold | null {
  const active = holds.filter((hold) => isHoldActive(hold.status));
  const tagged = active.find(
    (hold) => hold.request_id === requestId || (hold.reason ?? '').includes(requestId),
  );
  if (tagged) return tagged;
  return active.length === 1 && active[0]!.request_id === undefined ? active[0]! : null;
}
