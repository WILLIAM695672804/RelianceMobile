import type { ConfigContext, ExpoConfig } from 'expo/config';

const isProduction = process.env.EXPO_PUBLIC_ENV === 'production';
// Préproduction : identifiant et schéma propres, pour cohabiter avec la version de développement.
const isStaging = process.env.EXPO_PUBLIC_ENV === 'staging';
const appId = isStaging ? 'cm.reliance.mobile.preprod' : 'cm.reliance.mobile';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: isStaging ? 'Reliance Préprod' : 'Reliance',
  slug: 'reliance-mobile',
  version: '0.1.0',
  scheme: isStaging ? 'reliance-preprod' : 'reliance',
  // Rotation permise (ADR 0009) : ce réglage écrasait le « default » d'app.json.
  orientation: 'default',
  userInterfaceStyle: 'automatic',
  ios: {
    ...config.ios,
    bundleIdentifier: appId,
    supportsTablet: false,
    // HTTP en clair toléré hors production uniquement (backend local).
    infoPlist: isProduction ? {} : { NSAppTransportSecurity: { NSAllowsArbitraryLoads: true } },
  },
  android: {
    ...config.android,
    package: appId,
  },
  experiments: { typedRoutes: true },
  plugins: [
    'expo-router',
    'expo-localization',
    'expo-font',
    'expo-status-bar',
    [
      'expo-image-picker',
      {
        photosPermission:
          'Reliance accède à vos photos pour votre avatar et vos justificatifs d’identité.',
        cameraPermission:
          'Reliance utilise l’appareil photo pour photographier vos justificatifs d’identité.',
        microphonePermission: false,
      },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Reliance utilise votre position pour localiser votre demande et trouver les techniciens proches.',
      },
    ],
    ['expo-build-properties', { android: { usesCleartextTraffic: !isProduction } }],
  ],
});
