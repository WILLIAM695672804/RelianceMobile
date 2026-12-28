import * as Sentry from '@sentry/react-native';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { AppError } from '@/core/errors';

import { reportError, startMonitoring } from './monitoring';
import { routeOf, scrubText, scrubUrl } from './scrub';

const sentry = jest.mocked(Sentry);
const DSN = 'https://cle@o1.ingest.de.sentry.io/1';

const API = 'https://api.test';

const serverError = (url: string, status = 500) => {
  const config = { method: 'get', url } as InternalAxiosRequestConfig;
  return new AxiosError('Request failed', undefined, config, null, {
    status,
    data: {},
    statusText: '',
    headers: {},
    config,
  });
};

beforeEach(() => jest.clearAllMocks());

describe('démarrage', () => {
  it('reste inactif en développement ou sans adresse', () => {
    expect(startMonitoring({ env: 'development', sentryDsn: DSN, apiUrl: API })).toBe(false);
    expect(startMonitoring({ env: 'staging', sentryDsn: null, apiUrl: API })).toBe(false);
    expect(sentry.init).not.toHaveBeenCalled();
  });

  it('écarte les données personnelles avant tout envoi', () => {
    expect(startMonitoring({ env: 'staging', sentryDsn: DSN, apiUrl: API })).toBe(true);
    const options = sentry.init.mock.calls[0]![0];
    expect(options).toMatchObject({
      sendDefaultPii: false,
      replaysSessionSampleRate: 0,
      tracePropagationTargets: [API],
    });

    const event = options.beforeSend!(
      {
        type: undefined,
        request: { url: 'x' },
        contexts: { device: { name: 'Téléphone de Marie', model: 'S22' } },
        exception: { values: [{ value: 'refus pour marie@exemple.cm' }] },
      },
      {},
    ) as Sentry.ErrorEvent;
    expect(event.request).toBeUndefined();
    expect(event.contexts?.device).toEqual({ model: 'S22' });
    expect(event.exception?.values?.[0]?.value).toBe('refus pour [adresse]');

    const span = {
      description: 'GET https://a.b/c?q=Marie',
      data: {
        'http.query': 'q=Marie',
        'http.url': 'https://a.b/c?q=Marie',
        to: 'marie@exemple.cm',
      },
    };
    options.beforeSendTransaction!({ type: 'transaction', spans: [span] } as never, {});
    expect(span).toEqual({
      description: 'GET https://a.b/c',
      data: { 'http.url': 'https://a.b/c', to: '[adresse]' },
    });
    const log = { level: 'warn' as const, message: 'refus marie@exemple.cm' };
    expect(options.beforeSendLog!(log)?.message).toBe('refus [adresse]');

    expect(options.beforeBreadcrumb!({ category: 'console', message: 'x' })).toBeNull();
    expect(
      options.beforeBreadcrumb!({ category: 'xhr', data: { url: 'https://a.b/c?q=Marie' } }),
    ).toEqual({ category: 'xhr', data: { url: 'https://a.b/c' } });
  });
});

describe('tri des erreurs', () => {
  it.each(['network', 'timeout', 'validation', 'forbidden', 'unauthenticated'] as const)(
    'ignore %s',
    (kind) => {
      reportError(new AppError({ kind }));
      expect(sentry.captureException).not.toHaveBeenCalled();
    },
  );

  it('signale une panne du serveur une seule fois, regroupée par route', () => {
    reportError(serverError('/requests/12?page=2'));
    reportError(serverError('/requests/13'));
    expect(sentry.captureException).toHaveBeenCalledTimes(1);
    expect(sentry.captureException.mock.calls[0]![1]).toMatchObject({
      tags: { kind: 'server', status: 500, route: 'GET /requests/:id' },
      fingerprint: ['server', '500', 'GET /requests/:id'],
    });
  });

  it('signale une erreur de code', () => {
    const bug = new TypeError('undefined is not a function');
    reportError(bug);
    expect(sentry.captureException).toHaveBeenCalledWith(bug, { tags: { kind: 'unknown' } });
  });
});

describe('masquage', () => {
  it('masque numéros et positions sans toucher aux identifiants internes', () => {
    const id = '0b8f2c1e-1234-4123-8123-1234567890ab';
    expect(scrubText('+237 699 00 11 22 à 4.05123,9.70456')).toBe(
      '[numéro] à [position],[position]',
    );
    expect(scrubText(`demande ${id}`)).toBe(`demande ${id}`);
    expect(scrubUrl(`/requests/${id}?lat=4.05123`)).toBe(`/requests/${id}`);
    expect(routeOf(`/requests/${id}/quotes/7`)).toBe('/requests/:id/quotes/:id');
  });
});
