import Constants from 'expo-constants';
import type { ComponentType } from 'react';
import { Platform, TurboModuleRegistry } from 'react-native';

import { PrivateArea } from '@/core/monitoring';

import { GeoMapLibre } from './GeoMapLibre';
import type { GeoMapProps } from './geoMapModel';

export * from './geoMapModel';

/**
 * Google Maps n'est employé que si la version installée contient son module natif et si une clé a
 * été fournie à la compilation (`app.config.ts`) : sans l'un ou l'autre, l'écran s'interromprait.
 */
export function googleMapsReady(): boolean {
  const keys = Constants.expoConfig?.extra?.googleMaps as
    Partial<Record<string, boolean>> | undefined;
  return keys?.[Platform.OS] === true && TurboModuleRegistry.get('RNMapsAirModule') !== null;
}

// Chargement différé : importer react-native-maps sans son module natif lève une erreur.
const Engine: ComponentType<GeoMapProps> = googleMapsReady()
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('./GeoMapGoogle') as typeof import('./GeoMapGoogle')).GeoMapGoogle
  : GeoMapLibre;

/**
 * Carte géographique avec repères de personnes : Google Maps, à défaut MapLibre.
 * Masquée dans les enregistrements de Sentry : elle montre des domiciles et des trajets.
 */
export function GeoMap(props: GeoMapProps) {
  return (
    <PrivateArea style={{ flex: 1 }}>
      <Engine {...props} />
    </PrivateArea>
  );
}
