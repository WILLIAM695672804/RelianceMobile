import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useApiClient } from '@/core/api';
import type { Coordinates } from '@/shared/location';
import { googleMapsReady } from '@/shared/ui';

import { fetchJobRoute } from '../api/missionsApi';
import { decodePolyline, progressOnRoute } from '../model/route';
import { missionsKeys } from './missionsKeys';

/** Nouvelle demande tant que l'itinéraire manque ou que le technicien s'en écarte. */
const RETRY_MS = 20_000;

export interface TechnicianRoute {
  path: Coordinates[];
  minutes: number;
  kilometres: number;
  /** Part du trajet déjà parcourue, de 0 à 100. */
  percent: number;
  /** Tracé issu d'OpenStreetMap : sa licence impose d'en citer la source. */
  fromOpenStreetMap: boolean;
}

/**
 * Itinéraire et arrivée estimée. L'avancement est déduit de la position reçue, sans nouvel appel ;
 * le serveur décide seul de recalculer.
 */
export function useTechnicianRoute(
  jobId: string | null,
  position: Coordinates | null,
  enabled: boolean,
): TechnicianRoute | null {
  const api = useApiClient();
  const active = enabled && jobId !== null && position !== null;
  const key = missionsKeys.route(jobId ?? '');
  const latitude = position?.latitude;
  const longitude = position?.longitude;
  const isOff = (polyline: string | undefined) =>
    !polyline ||
    (latitude !== undefined &&
      longitude !== undefined &&
      progressOnRoute(decodePolyline(polyline), { latitude, longitude }).offRoute);
  const { data } = useQuery({
    queryKey: key,
    queryFn: () => fetchJobRoute(api, jobId!, googleMapsReady() ? 'google' : 'maplibre'),
    enabled: active,
    staleTime: Infinity,
    refetchInterval: (query) => (isOff(query.state.data?.polyline) ? RETRY_MS : false),
  });

  const polyline = data?.polyline;
  const path = useMemo(() => (polyline ? decodePolyline(polyline) : []), [polyline]);
  if (!active || !data || path.length < 2) return null;
  const progress = progressOnRoute(path, position);
  return {
    path: progress.path,
    minutes: Math.max(1, Math.ceil((data.duration_seconds * progress.remaining) / 60)),
    percent: Math.round((1 - progress.remaining) * 100),
    fromOpenStreetMap: data.provider === 'osrm',
    kilometres: (data.distance_meters * progress.remaining) / 1_000,
  };
}
