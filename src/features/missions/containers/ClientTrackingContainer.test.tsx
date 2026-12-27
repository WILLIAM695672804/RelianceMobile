import { screen, userEvent } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import clientMission from '@/test/fixtures/missions/client-mission.json';
import clientTracking from '@/test/fixtures/missions/client-tracking.json';
import { renderWithProviders } from '@/test/render';

import { missionsTranslations } from '../i18n';
import { ClientTrackingContainer, shortReference, trackingPhases } from './ClientTrackingContainer';

const JOB_ID = clientMission.data.job_id;
const t = (key: string) => key;

describe('trackingPhases', () => {
  it('marque les étapes franchies, la courante et celles à venir', () => {
    expect(trackingPhases('arrived', t).map((phase) => phase.state)).toEqual([
      'done',
      'done',
      'active',
      'todo',
      'todo',
    ]);
  });

  it('place une mission sans travail à sa première étape et clôt une mission terminée', () => {
    expect(trackingPhases(null, t)[0]!.state).toBe('active');
    expect(trackingPhases('completed', t).every((phase) => phase.state === 'done')).toBe(true);
  });
});

it('shortReference abrège l’identifiant de la demande', () => {
  expect(shortReference('d9416da5-609a-44df')).toBe('#D9416DA5');
});

function props() {
  return {
    onBack: jest.fn(),
    onChat: jest.fn(),
    onOpenQuotes: jest.fn(),
    onOpenQuality: jest.fn(),
    onOpenInvoice: jest.fn(),
    onCancel: jest.fn(),
  };
}

const withSettlement = (settlement: unknown, extra: object = {}) => ({
  ...clientMission,
  data: { ...clientMission.data, job_status: 'completed', settlement, ...extra },
});

async function setup(mission: unknown, tracking: unknown = clientTracking) {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onGet('/mission/active').reply(200, mission);
  mock.onGet(`/jobs/${JOB_ID}/tracking`).reply(200, tracking);
  const handlers = props();
  await renderWithProviders(<ClientTrackingContainer {...handlers} />, {
    api,
    translations: [missionsTranslations],
  });
  return { handlers, user: userEvent.setup() };
}

describe('ClientTrackingContainer', () => {
  it('propose le contrôle qualité d’une mission terminée et la messagerie', async () => {
    const { handlers, user } = await setup(
      withSettlement({ status: 'held', amount: 12000, invoice_id: 'f1' }),
    );

    await user.press(
      await screen.findByRole('button', { name: 'Contrôler et libérer le paiement' }),
    );
    expect(handlers.onOpenQuality).toHaveBeenCalledWith(
      clientMission.data.request.id,
      clientMission.data.technician.id,
    );
    expect(screen.getByText('12 000 FCFA gelés en séquestre')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Écrire à Technicien Démo' }));
    expect(handlers.onChat).toHaveBeenCalledWith(
      clientMission.data.technician.id,
      clientMission.data.request.title,
    );
  });

  it('confirme un paiement déjà versé sans proposer de le libérer à nouveau', async () => {
    await setup(withSettlement({ status: 'paid', amount: 12000, invoice_id: 'f1' }));

    expect(await screen.findByText(/12.000.FCFA versés au technicien/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Contrôler et libérer le paiement' })).toBeNull();
  });

  it('mène à la facture lorsque rien n’est bloqué', async () => {
    const { handlers, user } = await setup(
      withSettlement({ status: 'unpaid', amount: 12000, invoice_id: 'f1' }),
    );

    await user.press(await screen.findByRole('button', { name: 'Régler la facture' }));
    expect(handlers.onOpenInvoice).toHaveBeenCalledWith('f1');
  });

  it('précise avant le devis que le tarif est indicatif', async () => {
    await setup(withSettlement(null), { data: { ...clientTracking.data, status: 'arrived' } });

    expect(await screen.findByText(/Tarif proposé : 12.000.FCFA/)).toBeOnTheScreen();
    expect(
      screen.getByText(/Tarif indicatif\. .*négocier ou refuser avant tout travail/),
    ).toBeOnTheScreen();
  });

  it('annonce l’absence d’intervention en cours', async () => {
    await setup({ data: null });
    expect(await screen.findByText('Aucune intervention en cours.')).toBeOnTheScreen();
  });

  it('annonce l’arrivée et la distance du technicien en route', async () => {
    const api = axios.create({ baseURL: 'http://api.test/api/v1' });
    const mock = new MockAdapter(api);
    mock.onGet('/mission/active').reply(200, clientMission);
    mock.onGet(`/jobs/${JOB_ID}/tracking`).reply(200, {
      ...clientTracking,
      data: { ...clientTracking.data, status: 'en_route' },
    });
    mock.onGet('/position/technician').reply(200, { data: { latitude: 38.5, longitude: -120.2 } });
    mock.onGet(`/jobs/${JOB_ID}/route`, { params: { map: 'maplibre' } }).reply(200, {
      data: {
        provider: 'osrm',
        polyline: '_p~iF~ps|U_ulLnnqC',
        distance_meters: 3_400,
        duration_seconds: 720,
        computed_at: '2026-12-26T12:00:00Z',
      },
    });
    await renderWithProviders(<ClientTrackingContainer {...props()} />, {
      api,
      translations: [missionsTranslations],
    });

    expect(await screen.findByText('Dans 12 minutes')).toBeOnTheScreen();
    expect(screen.getByText(/Encore 3,4.km, hors trafic · © OpenStreetMap/)).toBeOnTheScreen();
  });
});
