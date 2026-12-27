import { useTranslation } from 'react-i18next';

import { distanceBetween, formatDistance } from '@/shared/format';
import type { Coordinates } from '@/shared/location';

import { useTechnicianRoute, type TechnicianRoute } from './useTechnicianRoute';

export interface Approach {
  /** Itinéraire routier, à défaut segment direct entre le technicien et le lieu. */
  path: Coordinates[] | undefined;
  route: TechnicianRoute | null;
  /** « Dans 12 minutes · 3,4 km », ou distance à vol d'oiseau sans itinéraire. */
  summary: string | null;
}

/** Coordonnées d'une adresse, ou `null` si elle n'est pas située. */
export function pointOf(
  address: { latitude?: number | null; longitude?: number | null } | null | undefined,
): Coordinates | null {
  return address?.latitude != null && address.longitude != null
    ? { latitude: address.latitude, longitude: address.longitude }
    : null;
}

/** Trajet du technicien vers le lieu d'intervention, tant qu'il est en route. */
export function useApproach(
  jobId: string | null,
  position: Coordinates | null,
  destination: Coordinates | null,
  enRoute: boolean,
): Approach {
  const { t } = useTranslation();
  const route = useTechnicianRoute(jobId, position, enRoute);
  if (!enRoute || !position || !destination) return { path: undefined, route: null, summary: null };
  if (route) {
    return {
      path: route.path,
      route,
      summary: `${t('missions:track.inMinutes', { count: route.minutes })} · ${formatDistance(route.kilometres)}`,
    };
  }
  return {
    path: [position, destination],
    route: null,
    summary: t('missions:track.asTheCrowFlies', {
      distance: formatDistance(distanceBetween(position, destination)),
    }),
  };
}
