import type { TransactionEvent } from '@sentry/core';
import * as Sentry from '@sentry/react-native';
import { isAxiosError } from 'axios';

import type { AppEnv } from '@/core/config';
import { normalizeError, type AppErrorKind } from '@/core/errors';

import { routeOf, scrubAttributes, scrubText, scrubUrl } from './scrub';

/** Pannes à corriger ; les refus attendus et les coupures de réseau n'en sont pas. */
const DEFECTS = new Set<AppErrorKind>(['server', 'contract', 'unknown']);
/** Un écran qui se relit en boucle ne doit pas épuiser le quota mensuel. */
const REPEAT_DELAY_MS = 10 * 60_000;
const lastReports = new Map<string, number>();

const navigation = Sentry.reactNavigationIntegration();

/** Retire d'un envoi ce qui désigne une personne. */
function anonymize<T extends Sentry.ErrorEvent | TransactionEvent>(event: T): T {
  delete event.request;
  delete event.server_name;
  // Nom donné au téléphone, souvent celui de son propriétaire.
  if (event.contexts?.device) delete event.contexts.device.name;
  return event;
}

/** Démarre Sentry dans les versions distribuées, si une adresse d'envoi est configurée. */
export function startMonitoring({
  env,
  sentryDsn,
  apiUrl,
}: Pick<AppEnv, 'env' | 'sentryDsn' | 'apiUrl'>): boolean {
  if (!sentryDsn || env === 'development') return false;
  Sentry.init({
    dsn: sentryDsn,
    environment: env,
    sendDefaultPii: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    tracesSampleRate: env === 'production' ? 0.1 : 1,
    // L'identifiant de suivi ne part que vers notre serveur.
    tracePropagationTargets: [apiUrl],
    enableLogs: true,
    // Enregistrement de l'écran autour d'une erreur seulement ; textes, images et cartes masqués.
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 1,
    integrations: [
      navigation,
      Sentry.mobileReplayIntegration({
        maskAllText: true,
        maskAllImages: true,
        maskAllVectors: true,
      }),
      Sentry.consoleLoggingIntegration({ levels: ['warn', 'error'] }),
    ],
    beforeSend: (event) => {
      if (event.message) event.message = scrubText(event.message);
      for (const exception of event.exception?.values ?? []) {
        if (exception.value) exception.value = scrubText(exception.value);
      }
      return anonymize(event);
    },
    beforeSendTransaction: (event) => {
      for (const span of event.spans ?? []) {
        if (span.description) span.description = scrubText(span.description.split('?')[0] ?? '');
        scrubAttributes(span.data);
      }
      scrubAttributes(event.contexts?.trace?.data);
      return anonymize(event);
    },
    beforeSendLog: (log) => {
      log.message = scrubText(String(log.message));
      scrubAttributes(log.attributes);
      return log;
    },
    beforeBreadcrumb: (breadcrumb) => {
      if (breadcrumb.category === 'console') return null;
      if (breadcrumb.message) breadcrumb.message = scrubText(breadcrumb.message);
      if (typeof breadcrumb.data?.url === 'string') {
        breadcrumb.data.url = scrubUrl(breadcrumb.data.url);
      }
      return breadcrumb;
    },
  });
  return true;
}

/** Signale une erreur déjà traitée par l'application, si elle révèle une panne. */
export function reportError(error: unknown): void {
  const { kind, status, cause } = normalizeError(error);
  if (!DEFECTS.has(kind)) return;

  const request = isAxiosError(cause) ? cause.config : undefined;
  const route = request
    ? `${(request.method ?? 'get').toUpperCase()} ${routeOf(request.url ?? '')}`
    : null;
  const original = cause ?? error;
  const key = [kind, status, route, original instanceof Error ? original.message : ''].join('|');
  const now = Date.now();
  if (now - (lastReports.get(key) ?? -Infinity) < REPEAT_DELAY_MS) return;
  lastReports.set(key, now);

  Sentry.captureException(original, {
    tags: { kind, ...(status ? { status } : {}), ...(route ? { route } : {}) },
    // Sans cela, Sentry réunirait toutes les pannes du serveur en un seul problème.
    ...(route ? { fingerprint: [kind, String(status ?? ''), route] } : {}),
  });
}

/** Rattache les erreurs au compte par son seul identifiant interne. */
export function identifyUser(user: { id: string | number; role?: string } | null): void {
  Sentry.setUser(user ? { id: String(user.id) } : null);
  Sentry.setTag('role', user?.role);
}

/** Retient l'écran affiché : dernier écran de l'erreur et parcours qui y a mené. */
export function trackScreen(screen: string): void {
  Sentry.setTag('screen', screen);
  Sentry.addBreadcrumb({ category: 'navigation', message: screen, level: 'info' });
}

/** Chronomètre les changements d'écran. */
export function watchNavigation(container: unknown): void {
  navigation.registerNavigationContainer(container);
}
