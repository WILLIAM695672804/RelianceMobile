import * as Location from 'expo-location';

import type { Coordinates } from './location';

export type WatchResult =
  { status: 'watching'; stop: () => void } | { status: 'denied' } | { status: 'unavailable' };

/** Déplacement minimal, en mètres, entre deux positions relevées. */
const DISTANCE_INTERVAL_M = 15;
const TIME_INTERVAL_MS = 10_000;

/** Suit la position de l'appareil tant que l'application est au premier plan. */
export async function watchDevice(onMove: (point: Coordinates) => void): Promise<WatchResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) return { status: 'denied' };
    const subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        distanceInterval: DISTANCE_INTERVAL_M,
        timeInterval: TIME_INTERVAL_MS,
      },
      ({ coords }) => onMove({ latitude: coords.latitude, longitude: coords.longitude }),
    );
    return { status: 'watching', stop: () => subscription.remove() };
  } catch {
    return { status: 'unavailable' };
  }
}
