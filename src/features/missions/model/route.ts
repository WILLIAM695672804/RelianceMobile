import type { Coordinates } from '@/shared/location';

/** Écart au tracé au-delà duquel un nouveau calcul est demandé (même seuil que le serveur). */
export const OFF_ROUTE_METERS = 150;

/** Décode une polyligne Google (précision 1e-5). */
export function decodePolyline(encoded: string): Coordinates[] {
  const points: Coordinates[] = [];
  const values: [number, number] = [0, 0];
  let index = 0;
  while (index < encoded.length) {
    for (const axis of [0, 1] as const) {
      let shift = 0;
      let result = 0;
      let byte: number;
      do {
        if (index >= encoded.length) return points;
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      values[axis] += result & 1 ? ~(result >> 1) : result >> 1;
    }
    points.push({ latitude: values[0] / 1e5, longitude: values[1] / 1e5 });
  }
  return points;
}

export interface RouteProgress {
  /** Tracé restant, depuis la position du technicien. */
  path: Coordinates[];
  /** Part du trajet restant à parcourir, de 0 à 1. */
  remaining: number;
  offRoute: boolean;
}

/** Avancement sur le tracé : point le plus proche, puis longueur restante jusqu'à l'arrivée. */
export function progressOnRoute(path: readonly Coordinates[], at: Coordinates): RouteProgress {
  const scaleY = 111_320;
  const scaleX = scaleY * Math.cos((at.latitude * Math.PI) / 180);
  const local = path.map((point) => ({
    x: (point.longitude - at.longitude) * scaleX,
    y: (point.latitude - at.latitude) * scaleY,
  }));
  let total = 0;
  let travelled = 0;
  let nearest = Infinity;
  let next = 0;
  for (let index = 1; index < local.length; index += 1) {
    const from = local[index - 1]!;
    const dx = local[index]!.x - from.x;
    const dy = local[index]!.y - from.y;
    const length = Math.hypot(dx, dy);
    const along =
      length > 0 ? Math.min(1, Math.max(0, -(from.x * dx + from.y * dy) / length ** 2)) : 0;
    const distance = Math.hypot(from.x + along * dx, from.y + along * dy);
    if (distance < nearest) {
      nearest = distance;
      travelled = total + along * length;
      next = index;
    }
    total += length;
  }
  if (total === 0) return { path: [...path], remaining: 1, offRoute: false };
  const offRoute = nearest > OFF_ROUTE_METERS;
  return {
    path: offRoute ? [...path] : [at, ...path.slice(next)],
    remaining: 1 - travelled / total,
    offRoute,
  };
}
