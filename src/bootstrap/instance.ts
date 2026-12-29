import Constants from 'expo-constants';
import { getLocales } from 'expo-localization';

import { nativeCookieReader } from '@/core/api';
import { appEnv } from '@/core/config';
import { createLanguagePreference, resolveLanguage } from '@/core/i18n';
import { startMonitoring } from '@/core/monitoring';
import { startConnectivitySync } from '@/core/offline';
import { createMmkvStore } from '@/core/storage';
import { agencyTranslations } from '@/features/agency';
import {
  authTranslations,
  createOnboardingFlag,
  createSocialAttemptStore,
  type SocialAuthDeps,
} from '@/features/auth';
import { billingTranslations } from '@/features/billing';
import { legalTranslations } from '@/features/legal';
import { chatTranslations } from '@/features/chat';
import { createSearchHistory, directoryTranslations } from '@/features/directory';
import { disputesTranslations } from '@/features/disputes';
import { interventionsTranslations } from '@/features/interventions';
import { kycTranslations } from '@/features/kyc';
import { matchingTranslations } from '@/features/matching';
import { missionsTranslations } from '@/features/missions';
import { notificationsTranslations } from '@/features/notifications';
import { planningTranslations } from '@/features/planning';
import { profileTranslations } from '@/features/profile';
import { requestsTranslations } from '@/features/requests';
import { socialTranslations } from '@/features/social';
import { reviewsTranslations } from '@/features/reviews';
import { walletTranslations } from '@/features/wallet';

import { createServices } from './createServices';
import { forgetPhone } from './pushRegistration';
import { applySavedTheme } from './themePreference';

// En premier : une panne au démarrage doit aussi être signalée.
startMonitoring(appEnv);
startConnectivitySync();
applySavedTheme();

/** Langue choisie dans les paramètres ; stockage distinct, conservé à la déconnexion. */
export const languagePreference = createLanguagePreference(createMmkvStore('reliance.preferences'));

/** Fil d'accueil : vu une fois pour toutes, dans le même stockage que la langue. */
export const onboardingFlag = createOnboardingFlag(createMmkvStore('reliance.preferences'));

const { scheme } = Constants.expoConfig ?? {};

/** Connexion par Google et Apple : tentative en cours et schéma des liens de retour. */
export const socialAuth: SocialAuthDeps = {
  attempts: createSocialAttemptStore(createMmkvStore('reliance.preferences')),
  scheme: (Array.isArray(scheme) ? scheme[0] : scheme) ?? 'reliance',
};

/** Historique des recherches de l'annuaire, dans le stockage des préférences. */
export const searchHistory = createSearchHistory(createMmkvStore('reliance.preferences'));

/** Services de l'application, créés une fois au chargement du module. */
export const services = createServices({
  env: appEnv,
  cookies: nativeCookieReader,
  beforeLogout: forgetPhone,
  sessionStorage: createMmkvStore('reliance.session'),
  cacheStorage: createMmkvStore('reliance.query-cache'),
  appVersion: Constants.expoConfig?.version ?? '0.0.0',
  language:
    languagePreference.read() ?? resolveLanguage(getLocales().map((locale) => locale.languageTag)),
  translations: [
    authTranslations,
    profileTranslations,
    kycTranslations,
    requestsTranslations,
    matchingTranslations,
    missionsTranslations,
    interventionsTranslations,
    disputesTranslations,
    billingTranslations,
    notificationsTranslations,
    chatTranslations,
    walletTranslations,
    reviewsTranslations,
    planningTranslations,
    agencyTranslations,
    socialTranslations,
    directoryTranslations,
    legalTranslations,
  ],
});
