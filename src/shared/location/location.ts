import * as Location from 'expo-location';
import { Linking, Platform } from 'react-native';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/** Lieu retenu pour une intervention. */
export interface Place extends Coordinates {
  /** Adresse lisible, si elle est connue. */
  label: string | null;
  city: string | null;
}

export type LocateResult =
  { status: 'located'; place: Place } | { status: 'denied' } | { status: 'unavailable' };

type GeocodedAddress = Partial<
  Pick<Location.LocationGeocodedAddress, 'street' | 'name' | 'city' | 'formattedAddress'>
>;

/** Code de localisation ouvert (« 3P5X+GPQ ») : illisible pour un client, il est écarté. */
const PLUS_CODE = /^[23456789CFGHJMPQRVWX]{2,8}\+[23456789CFGHJMPQRVWX]{0,3}$/i;

export function describeAddress(address: GeocodedAddress | undefined): string | null {
  if (!address) return null;
  const readable = (part: string | null | undefined): part is string =>
    Boolean(part && part.trim() && !PLUS_CODE.test(part.trim()));
  if (address.formattedAddress) {
    const parts = address.formattedAddress
      .split(',')
      .map((part) => part.trim())
      .filter(readable);
    if (parts.length > 0) return parts.join(', ');
  }
  const parts = [address.street ?? address.name, address.city].filter(readable);
  return parts.length > 0 ? parts.join(', ') : null;
}

/** Délai accordé au GPS, puis au géocodeur : au-delà, un repli vaut mieux qu'une attente. */
const POSITION_TIMEOUT_MS = 12_000;
const GEOCODER_TIMEOUT_MS = 5_000;
/** Ancienneté admise de la dernière position connue. */
const LAST_KNOWN_MAX_AGE_MS = 10 * 60_000;

function withTimeout<T>(task: Promise<T>, delay: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('délai dépassé')), delay);
    task.then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Sur Android, propose d'activer la localisation lorsqu'elle est coupée. */
async function ensureServices(): Promise<void> {
  if (Platform.OS !== 'android' || (await Location.hasServicesEnabledAsync())) return;
  await Location.enableNetworkProviderAsync();
}

/** Position fraîche, à défaut la dernière connue si elle est récente. */
async function currentPosition(): Promise<Location.LocationObject> {
  try {
    return await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      POSITION_TIMEOUT_MS,
    );
  } catch (error) {
    const known = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
    if (known) return known;
    throw error;
  }
}

/** Adresse d'un point ; indéfinie si le géocodeur échoue ou tarde. */
async function addressAt(point: Coordinates): Promise<GeocodedAddress | undefined> {
  const [address] = await withTimeout(
    Location.reverseGeocodeAsync(point),
    GEOCODER_TIMEOUT_MS,
  ).catch((): GeocodedAddress[] => []);
  return address;
}

/** Position courante de l'appareil, après sollicitation de l'autorisation « pendant l'utilisation ». */
export async function locateDevice(): Promise<LocateResult> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) return { status: 'denied' };
  try {
    await ensureServices();
    const position = await currentPosition();
    const coordinates = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    };
    const address = await addressAt(coordinates);
    return {
      status: 'located',
      place: { ...coordinates, label: describeAddress(address), city: address?.city ?? null },
    };
  } catch {
    return { status: 'unavailable' };
  }
}

/**
 * Coordonnées d'une adresse saisie ; `null` si elle est vide, introuvable ou si le géocodeur échoue.
 * L'autorisation est sollicitée au préalable (exigée par le géocodeur Android), sans être bloquante.
 */
export async function geocodeAddress(query: string): Promise<Place | null> {
  const address = query.trim();
  if (!address) return null;
  try {
    await Location.requestForegroundPermissionsAsync();
    const [result] = await Location.geocodeAsync(address);
    if (!result) return null;
    const point = { latitude: result.latitude, longitude: result.longitude };
    return { ...point, label: address, city: (await addressAt(point))?.city ?? null };
  } catch {
    return null;
  }
}

/** Ouvre les réglages de l'application (autorisations refusées). */
export function openAppSettings(): void {
  void Linking.openSettings();
}
