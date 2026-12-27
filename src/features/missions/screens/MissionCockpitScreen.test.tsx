import { fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import { Linking } from 'react-native';
import MockAdapter from 'axios-mock-adapter';

import { createSessionStore } from '@/core/session';
import { matchingTranslations } from '@/features/matching';
import activeMission from '@/test/fixtures/missions/active-mission.json';
import jobCreated from '@/test/fixtures/missions/job-created.json';
import jobInProgress from '@/test/fixtures/missions/job-in-progress.json';
import positionUpdated from '@/test/fixtures/missions/position-updated.json';
import { buildSessionUser } from '@/test/fixtures/users';
import { renderWithProviders } from '@/test/render';

import { missionsTranslations } from '../i18n';
import { MissionCockpitScreen } from './MissionCockpitScreen';

const NBSP = ' ';
const JOB_ID = jobCreated.data.id;

/** Mission acceptée, avec ou sans suivi démarré. */
function missionWith(job: unknown) {
  return { status: 'success', data: { ...activeMission.data, job } };
}

async function setup(reply: [number, unknown] = [200, missionWith(null)]) {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onGet('/proposals/active-mission').reply(...reply);
  const onOpenHistory = jest.fn();
  await renderWithProviders(<MissionCockpitScreen onOpenHistory={onOpenHistory} />, {
    api,
    translations: [missionsTranslations, matchingTranslations],
  });
  return { mock, onOpenHistory, user: userEvent.setup() };
}

describe('MissionCockpitScreen (E13, E14)', () => {
  it('annonce l’absence de mission acceptée', async () => {
    await setup([200, { status: 'success', data: null }]);

    expect(await screen.findByText('Aucune mission acceptée pour le moment.')).toBeOnTheScreen();
  });

  it('présente la mission et démarre le suivi', async () => {
    const { mock, user } = await setup();
    mock.onPost('/jobs').reply(201, jobCreated);

    expect(await screen.findByText(activeMission.data.request.title)).toBeOnTheScreen();
    expect(screen.getByText('Client : Client Démo')).toBeOnTheScreen();
    expect(screen.getByText(`Tarif proposé : 12${NBSP}000${NBSP}FCFA`)).toBeOnTheScreen();
    expect(screen.getByText('Lieu : Yaoundé')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Démarrer l’intervention' }));

    await waitFor(() => expect(mock.history.post).toHaveLength(1));
    expect(JSON.parse(mock.history.post[0]?.data as string)).toEqual({
      request_id: activeMission.data.request.id,
    });
  });

  it('fait avancer le statut d’un cran', async () => {
    const { mock, user } = await setup([
      200,
      missionWith({ id: JOB_ID, status: 'en_route', phases: null, started_at: null }),
    ]);
    mock.onPatch(`/jobs/${JOB_ID}/status`).reply(200, jobCreated);

    await user.press(await screen.findByRole('button', { name: 'Je suis arrivé' }));

    await waitFor(() => expect(mock.history.patch).toHaveLength(1));
    expect(JSON.parse(mock.history.patch[0]?.data as string)).toEqual({ status: 'arrived' });
  });

  it('affiche la carte de l’intervention et guide vers le client', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    const { user } = await setup();

    expect(await screen.findByTestId('carte-mission')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Me guider avec Google Maps' }));
    expect(open).toHaveBeenCalledWith(expect.stringContaining('3.848'));
  });

  it('retient les travaux tant que le devis n’est ni accepté ni bloqué', async () => {
    const job = { id: JOB_ID, status: 'arrived', phases: null, started_at: null };
    await setup([
      200,
      { status: 'success', data: { ...activeMission.data, job, settlement: null } },
    ]);

    expect(await screen.findByText(/Envoyez votre devis/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Démarrer les travaux' })).toBeNull();
  });

  it('montre la contre-proposition du client et le transport garanti', async () => {
    const job = { id: JOB_ID, status: 'arrived', phases: null, started_at: null };
    const quote = { id: 'q1', status: 'countered', total_amount: 20000, counter_amount: 15000 };
    const travel = { status: 'held', amount: 2000 };
    await setup([
      200,
      { status: 'success', data: { ...activeMission.data, job, settlement: null, quote, travel } },
    ]);

    expect(
      await screen.findByText(
        `Le client propose 15${NBSP}000${NBSP}FCFA : acceptez, maintenez votre prix ou refaites un devis.`,
      ),
    ).toBeOnTheScreen();
    expect(screen.getByText(`Transport garanti : 2${NBSP}000${NBSP}FCFA`)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Démarrer les travaux' })).toBeNull();
  });

  it('autorise les travaux une fois le montant du devis bloqué', async () => {
    const job = { id: JOB_ID, status: 'arrived', phases: null, started_at: null };
    const settlement = { status: 'held', amount: 25000, invoice_id: 'f1' };
    await setup([200, { status: 'success', data: { ...activeMission.data, job, settlement } }]);

    expect(
      await screen.findByText(`Devis accepté : 25${NBSP}000${NBSP}FCFA bloqués`),
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Démarrer les travaux' })).toBeOnTheScreen();
  });

  it('termine la mission avec un compte rendu', async () => {
    const { mock, user } = await setup([
      200,
      missionWith({ id: JOB_ID, status: 'in_progress', phases: null, started_at: null }),
    ]);
    mock.onPatch(`/jobs/${JOB_ID}/status`).reply(200, jobInProgress);

    await user.press(await screen.findByRole('button', { name: 'Terminer la mission' }));
    expect(
      screen.getByText(`Confirmez l’achèvement de « ${activeMission.data.request.title} ».`),
    ).toBeOnTheScreen();
    await fireEvent.changeText(
      screen.getByLabelText('Compte rendu (facultatif)'),
      'Prise remplacée.',
    );
    await user.press(screen.getByRole('button', { name: 'Terminer' }));

    await waitFor(() => expect(mock.history.patch).toHaveLength(1));
    expect(JSON.parse(mock.history.patch[0]?.data as string)).toEqual({
      status: 'completed',
      completion_notes: 'Prise remplacée.',
    });
  });

  it('partage la position du technicien', async () => {
    const { mock, user } = await setup([
      200,
      missionWith({ id: JOB_ID, status: 'en_route', phases: null, started_at: null }),
    ]);
    mock.onPost('/position/update').reply(200, positionUpdated);

    await user.press(await screen.findByRole('button', { name: 'Partager ma position' }));

    expect(await screen.findByText('Position transmise au client.')).toBeOnTheScreen();
    expect(JSON.parse(mock.history.post[0]?.data as string)).toEqual({
      latitude: 3.848,
      longitude: 11.5021,
    });
  });

  it('propose les phases pendant les travaux et l’historique', async () => {
    const { onOpenHistory, user } = await setup([
      200,
      missionWith({
        id: JOB_ID,
        status: 'in_progress',
        phases: [{ title: 'Diagnostic', status: 'completed', notes: null }],
        started_at: null,
      }),
    ]);

    expect(await screen.findByText('Phases de travail')).toBeOnTheScreen();
    expect(screen.getByText('Diagnostic')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Historique des missions' }));
    expect(onOpenHistory).toHaveBeenCalledTimes(1);
  });

  it('clôt le cockpit lorsque la mission est terminée', async () => {
    await setup([
      200,
      missionWith({ id: JOB_ID, status: 'completed', phases: null, started_at: null }),
    ]);

    expect(await screen.findByText('Mission terminée.')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Terminer la mission' })).not.toBeOnTheScreen();
  });

  it('ouvre les devis de la demande', async () => {
    const onOpenQuotes = jest.fn();
    const api = axios.create({ baseURL: 'http://api.test/api/v1' });
    const mock = new MockAdapter(api);
    mock.onGet('/proposals/active-mission').reply(200, missionWith(null));
    await renderWithProviders(
      <MissionCockpitScreen onOpenHistory={jest.fn()} onOpenQuotes={onOpenQuotes} />,
      { api, translations: [missionsTranslations, matchingTranslations] },
    );
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Devis' }));

    expect(onOpenQuotes).toHaveBeenCalledWith(activeMission.data.request.id);
  });

  it('ouvre une conversation avec le client', async () => {
    const onContact = jest.fn();
    const api = axios.create({ baseURL: 'http://api.test/api/v1' });
    const mock = new MockAdapter(api);
    mock.onGet('/proposals/active-mission').reply(200, missionWith(null));
    await renderWithProviders(
      <MissionCockpitScreen onOpenHistory={jest.fn()} onContact={onContact} />,
      { api, translations: [missionsTranslations, matchingTranslations] },
    );
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Contacter le client' }));

    expect(onContact).toHaveBeenCalledWith(activeMission.data.client.id);
  });

  it('planifie un rendez-vous pour la demande en cours', async () => {
    const onPlanAppointment = jest.fn();
    const api = axios.create({ baseURL: 'http://api.test/api/v1' });
    const mock = new MockAdapter(api);
    mock.onGet('/proposals/active-mission').reply(200, missionWith(null));
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('technicien', { id: 'u1' }));
    await renderWithProviders(
      <MissionCockpitScreen onOpenHistory={jest.fn()} onPlanAppointment={onPlanAppointment} />,
      { api, sessionStore, translations: [missionsTranslations, matchingTranslations] },
    );
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Planifier un rendez-vous' }));

    expect(onPlanAppointment).toHaveBeenCalledWith(activeMission.data.request.id, 'u1');
  });
});
