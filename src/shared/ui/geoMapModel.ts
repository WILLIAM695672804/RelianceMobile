import type { Ref } from 'react';

/** Style vectoriel OpenFreeMap, identique à celui de la version web (`maplibre-gl`) ; repli sans Google Maps. */
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

/** Centre retenu lorsqu'aucune coordonnée n'est connue : Yaoundé. */
export const DEFAULT_CENTER: GeoPoint = { latitude: 3.848, longitude: 11.5021 };

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface GeoPin extends GeoPoint {
  id: string;
  /** Nom de la personne : initiales dans le repère. */
  label: string;
  /** Photo de profil ; à défaut, les initiales. */
  photo?: string | null;
  color?: string;
  onPress?: () => void;
}

export interface GeoMapProps {
  pins?: readonly GeoPin[];
  /** Position de l'utilisateur ou du lieu d'intervention. */
  you?: GeoPoint | null;
  /** Zone d'intervention : cercle de ce rayon autour de `zoneCenter` (ou de `you`). */
  radiusKm?: number | null;
  zoneCenter?: GeoPoint | null;
  /** Aperçu : carte figée, sans gestes ni ornements. */
  compact?: boolean;
  /** Marge intérieure de cadrage, en points (panneaux superposés à la carte). */
  padding?: { top?: number; bottom?: number; left?: number; right?: number };
  /** Point mis en avant : la caméra s'y rend lorsqu'il change après l'affichage initial. */
  focus?: GeoPoint | null;
  /** Itinéraire à tracer. */
  route?: readonly GeoPoint[];
  /** Point désigné au toucher ; rend ses gestes à une carte compacte. */
  onPick?: (point: GeoPoint) => void;
  /** Commandes de zoom pilotées par l'écran (boutons « + » et « − »). */
  ref?: Ref<GeoMapHandle>;
  testID?: string;
}

export interface GeoMapHandle {
  zoomIn: () => void;
  zoomOut: () => void;
}

/** Rayon de regroupement, en points d'écran : en deçà, deux repères se chevauchent. */
const CLUSTER_RADIUS_PX = 44;

export interface PinCluster {
  lead: GeoPin;
  members: GeoPin[];
}

/**
 * Regroupe les repères trop proches au zoom courant : un seul repère porte alors le nombre de
 * personnes. Le seuil vaut `CLUSTER_RADIUS_PX` converti en degrés (tuiles de 512 points) ; sans
 * zoom connu, aucun regroupement n'est fait.
 */
export function clusterPins(pins: readonly GeoPin[], zoom: number | null): PinCluster[] {
  if (zoom === null) return pins.map((pin) => ({ lead: pin, members: [pin] }));
  const threshold = (CLUSTER_RADIUS_PX * 360) / (512 * 2 ** zoom);
  const clusters: PinCluster[] = [];
  for (const pin of pins) {
    const scale = Math.cos((pin.latitude * Math.PI) / 180);
    const near = clusters.find(
      ({ lead }) =>
        Math.hypot((lead.longitude - pin.longitude) * scale, lead.latitude - pin.latitude) <
        threshold,
    );
    if (near) near.members.push(pin);
    else clusters.push({ lead: pin, members: [pin] });
  }
  return clusters;
}

const EARTH_KM_PER_DEGREE = 111.32;

/** Polygone approchant un cercle de `radiusKm` autour de `center` (GeoJSON, longitude d'abord). */
export function circlePolygon(center: GeoPoint, radiusKm: number, steps = 48): GeoJSON.Feature {
  const latRadius = radiusKm / EARTH_KM_PER_DEGREE;
  const lngRadius = radiusKm / (EARTH_KM_PER_DEGREE * Math.cos((center.latitude * Math.PI) / 180));
  const ring = Array.from({ length: steps + 1 }, (_, index) => {
    const angle = (2 * Math.PI * index) / steps;
    return [
      center.longitude + lngRadius * Math.cos(angle),
      center.latitude + latRadius * Math.sin(angle),
    ];
  });
  return { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } };
}

type Bounds = [west: number, south: number, east: number, north: number];

/** Emprise couvrant tous les points (et le cercle de zone), ou `null` pour un point unique. */
export function boundsOf(points: readonly GeoPoint[], margin = 0.004): Bounds | null {
  if (points.length < 2) return null;
  const lats = points.map((point) => point.latitude);
  const lngs = points.map((point) => point.longitude);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);
  const south = Math.min(...lats);
  const north = Math.max(...lats);
  if (east - west < 1e-6 && north - south < 1e-6) return null;
  return [west - margin, south - margin, east + margin, north + margin];
}

/** Points à cadrer : repères, position et étendue de la zone d'intervention. */
export function framePointsOf({
  pins = [],
  you = null,
  radiusKm = null,
  zoneCenter = null,
}: Pick<GeoMapProps, 'pins' | 'you' | 'radiusKm' | 'zoneCenter'>): GeoPoint[] {
  const points: GeoPoint[] = [...pins, ...(you ? [you] : [])];
  const center = zoneCenter ?? you;
  if (center && radiusKm) {
    const latRadius = radiusKm / EARTH_KM_PER_DEGREE;
    points.push(
      { latitude: center.latitude + latRadius, longitude: center.longitude },
      { latitude: center.latitude - latRadius, longitude: center.longitude },
    );
  }
  return points;
}
