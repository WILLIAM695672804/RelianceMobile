import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

import type { ConfigContext, ExpoConfig } from 'expo/config';

const isProduction = process.env.EXPO_PUBLIC_ENV === 'production';
// Préproduction : identifiant et schéma propres, pour cohabiter avec la version de développement.
const isStaging = process.env.EXPO_PUBLIC_ENV === 'staging';
// Versions remises à des tiers (préproduction, production) : clé privée, ARM seul, permissions réduites.
const isDistributed = isStaging || isProduction;
const appId = isStaging ? 'cm.reliance.mobile.preprod' : 'cm.reliance.mobile';

// Clés inscrites dans l'application compilée : à restreindre à son identifiant chez Google Cloud.
const googleMapsKeys = {
  android: process.env.GOOGLE_MAPS_ANDROID_API_KEY || undefined,
  ios: process.env.GOOGLE_MAPS_IOS_API_KEY || undefined,
};

// Envoi du code source à Sentry pendant la compilation : seulement si le jeton est fourni.
const sentryUpload = Boolean(process.env.SENTRY_AUTH_TOKEN);

// Fichier de Firebase, hors du dépôt : sans lui, l'application fonctionne sans alertes à distance.
const firebaseFile = './google-services.json';
const hasFirebase = existsSync(resolve(__dirname, firebaseFile));

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Reliance',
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
    googleServicesFile: hasFirebase ? firebaseFile : undefined,
    // Permission sensible héritée du modèle Expo ; seule la surcouche de débogage de React Native s'en sert.
    blockedPermissions: isDistributed ? ['android.permission.SYSTEM_ALERT_WINDOW'] : [],
  },
  // Présence des clés seulement : `GeoMap` se replie sur MapLibre lorsqu'elles manquent.
  extra: {
    ...config.extra,
    googleMaps: { android: Boolean(googleMapsKeys.android), ios: Boolean(googleMapsKeys.ios) },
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
      'expo-camera',
      {
        cameraPermission:
          'Reliance utilise l’appareil photo pour photographier vos justificatifs d’identité.',
        microphonePermission: false,
        recordAudioAndroid: false,
        barcodeScannerEnabled: false,
      },
    ],
    [
      'expo-notifications',
      { icon: './assets/notification-icon.png', color: '#c2410c', defaultChannel: 'missions' },
    ],
    [
      'expo-local-authentication',
      { faceIDPermission: 'Reliance utilise Face ID pour confirmer vos paiements.' },
    ],
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Reliance utilise votre position pour localiser votre demande et trouver les techniciens proches.',
      },
    ],
    [
      'react-native-maps',
      {
        androidGoogleMapsApiKey: googleMapsKeys.android,
        iosGoogleMapsApiKey: googleMapsKeys.ios,
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: !isProduction,
          // x86 et x86_64 ne servent qu'aux émulateurs et pèsent près de la moitié de l'APK.
          buildArchs: isDistributed
            ? ['armeabi-v7a', 'arm64-v8a']
            : ['armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64'],
        },
      },
    ],
    ...(isDistributed ? ['./plugins/withReleaseSigning'] : []),
    ...(sentryUpload
      ? [
          [
            '@sentry/react-native/expo',
            { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
          ] as [string, object],
        ]
      : []),
  ],
});
