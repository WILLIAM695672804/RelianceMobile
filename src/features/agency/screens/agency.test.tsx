import { fireEvent, screen, userEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import technicians from '@/test/fixtures/directory/technicians.json';
import agencyUpdated from '@/test/fixtures/agency/agency-updated.json';
import members from '@/test/fixtures/agency/members.json';
import myAgency from '@/test/fixtures/agency/my-agency.json';
import { renderWithProviders } from '@/test/render';

import { agencyTranslations } from '../i18n';
import { AgencyScreen } from './AgencyScreen';
import { AgencyTeamScreen } from './AgencyTeamScreen';
import { TechnicianAgencyScreen } from './TechnicianAgencyScreen';

const AGENCY = myAgency.data;
const FIRST_MEMBER = members.data[0]!;
const CANDIDATE = technicians.data[0]!;
const INVITATIONS = {
  data: [
    {
      id: 'i1',
      contact: '690000000',
      technician: null,
      status: 'pending',
      expires_at: '2027-01-12T10:00:00Z',
    },
    {
      id: 'i2',
      contact: 'refus@example.test',
      technician: null,
      status: 'declined',
      expires_at: '2027-01-12T10:00:00Z',
    },
  ],
};
const RECEIVED = {
  id: 'i1',
  role: 'member',
  expires_at: '2027-01-12T10:00:00Z',
  agency: { id: 'a2', name: 'Dépann Express', description: null, address: 'Akwa' },
};

function setupApi() {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  return { api, mock: new MockAdapter(api) };
}

describe('AgencyScreen (E07)', () => {
  it('présente la fiche de l’agence et ouvre l’équipe', async () => {
    const { api, mock } = setupApi();
    mock.onGet('/my-agency').reply(200, myAgency);
    const onOpenTeam = jest.fn();
    await renderWithProviders(<AgencyScreen onOpenTeam={onOpenTeam} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    expect(await screen.findByText(AGENCY.name)).toBeOnTheScreen();
    expect(screen.getByText(`Équipe : ${AGENCY.members.length} membre(s)`)).toBeOnTheScreen();
    expect(screen.getByText(`Présentation : ${AGENCY.description}`)).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Gérer l’équipe' }));
    expect(onOpenTeam).toHaveBeenCalledWith(AGENCY.id);
  });

  it('propose la création quand aucune agence n’est rattachée', async () => {
    const { api, mock } = setupApi();
    mock.onGet('/my-agency').reply(200, { data: null, message: 'Aucune agence' });
    mock.onPost('/agencies').reply(201, agencyUpdated);
    await renderWithProviders(<AgencyScreen onOpenTeam={jest.fn()} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    expect(
      await screen.findByText(
        'Vous n’avez pas encore d’agence : créez-la pour constituer votre équipe.',
      ),
    ).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Nom de l’agence'), 'Agence de démonstration');
    await user.press(screen.getByRole('button', { name: 'Créer l’agence' }));

    expect(await screen.findByText('Agence créée.')).toBeOnTheScreen();
    expect(JSON.parse(mock.history.post[0]?.data as string)).toEqual({
      name: 'Agence de démonstration',
    });
  });

  it('refuse une fiche sans nom et enregistre une modification', async () => {
    const { api, mock } = setupApi();
    mock.onGet('/my-agency').reply(200, myAgency);
    mock.onPut(`/agencies/${AGENCY.id}`).reply(200, agencyUpdated);
    await renderWithProviders(<AgencyScreen onOpenTeam={jest.fn()} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Modifier la fiche' }));
    await fireEvent.changeText(screen.getByLabelText('Nom de l’agence'), ' ');
    await user.press(screen.getByRole('button', { name: 'Enregistrer la fiche' }));
    expect(await screen.findByText('Indiquez le nom de l’agence.')).toBeOnTheScreen();

    await fireEvent.changeText(screen.getByLabelText('Nom de l’agence'), 'Agence révisée');
    await user.press(screen.getByRole('button', { name: 'Enregistrer la fiche' }));

    expect(await screen.findByText('Fiche enregistrée.')).toBeOnTheScreen();
    expect(JSON.parse(mock.history.put[0]?.data as string)).toMatchObject({
      name: 'Agence révisée',
    });
  });
});

describe('AgencyTeamScreen', () => {
  it('liste l’équipe et ses rôles', async () => {
    const { api, mock } = setupApi();
    mock.onGet(`/agencies/${AGENCY.id}/members`).reply(200, members);
    mock.onGet(`/agencies/${AGENCY.id}/invitations`).reply(200, { data: [] });
    mock.onGet('/technicians').reply(200, technicians);
    await renderWithProviders(<AgencyTeamScreen agencyId={AGENCY.id} />, {
      api,
      translations: [agencyTranslations],
    });

    expect((await screen.findAllByText(FIRST_MEMBER.user.name)).length).toBeGreaterThan(0);
    expect(screen.getByText('Administrateur')).toBeOnTheScreen();
    expect(screen.getByText('Technicien')).toBeOnTheScreen();
  });

  it('invite un technicien choisi dans l’annuaire', async () => {
    const { api, mock } = setupApi();
    mock.onGet(`/agencies/${AGENCY.id}/members`).reply(200, { data: [] });
    mock.onGet(`/agencies/${AGENCY.id}/invitations`).reply(200, INVITATIONS);
    mock.onGet('/technicians').reply(200, technicians);
    mock.onPost(`/agencies/${AGENCY.id}/invitations`).reply(201, { message: 'Invitation envoyée' });
    await renderWithProviders(<AgencyTeamScreen agencyId={AGENCY.id} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    expect(await screen.findByText('Aucun membre pour le moment.')).toBeOnTheScreen();
    const [addButton] = await screen.findAllByRole('button', {
      name: `Inviter : ${CANDIDATE.name}`,
    });
    await user.press(addButton!);

    expect(
      await screen.findByText('Invitation envoyée : le technicien doit la confirmer.'),
    ).toBeOnTheScreen();
    expect(JSON.parse(mock.history.post[0]?.data as string)).toEqual({
      user_id: CANDIDATE.id,
    });
  });

  it('retire un membre après confirmation', async () => {
    const { api, mock } = setupApi();
    mock.onGet(`/agencies/${AGENCY.id}/members`).reply(200, members);
    mock.onGet(`/agencies/${AGENCY.id}/invitations`).reply(200, { data: [] });
    mock.onGet('/technicians').reply(200, technicians);
    mock
      .onDelete(`/agencies/${AGENCY.id}/members/${members.data[1]!.user_id}`)
      .reply(200, { message: 'Membre retiré' });
    await renderWithProviders(<AgencyTeamScreen agencyId={AGENCY.id} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    const buttons = await screen.findAllByRole('button', { name: /^Retirer : / });
    await user.press(buttons[buttons.length - 1]!);
    await user.press(screen.getByRole('button', { name: 'Confirmer' }));

    expect(await screen.findByText('Membre retiré.')).toBeOnTheScreen();
    await waitFor(() => expect(mock.history.delete).toHaveLength(1));
  });

  it('affiche le message du serveur pour un membre déjà rattaché', async () => {
    const { api, mock } = setupApi();
    mock.onGet(`/agencies/${AGENCY.id}/members`).reply(200, { data: [] });
    mock.onGet(`/agencies/${AGENCY.id}/invitations`).reply(200, INVITATIONS);
    mock.onGet('/technicians').reply(200, technicians);
    mock
      .onPost(`/agencies/${AGENCY.id}/invitations`)
      .reply(422, { message: "L'utilisateur est déjà membre" });
    await renderWithProviders(<AgencyTeamScreen agencyId={AGENCY.id} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    const [addButton] = await screen.findAllByRole('button', {
      name: `Inviter : ${CANDIDATE.name}`,
    });
    await user.press(addButton!);

    expect(await screen.findByText("L'utilisateur est déjà membre")).toBeOnTheScreen();
  });

  it('invite par contact et annule une invitation en attente', async () => {
    const { api, mock } = setupApi();
    mock.onGet(`/agencies/${AGENCY.id}/members`).reply(200, members);
    mock.onGet(`/agencies/${AGENCY.id}/invitations`).reply(200, INVITATIONS);
    mock.onGet('/technicians').reply(200, technicians);
    mock.onPost(`/agencies/${AGENCY.id}/invitations`).reply(201, { message: 'Envoyée' });
    mock.onDelete(`/agencies/${AGENCY.id}/invitations/i1`).reply(200, { message: 'Annulée' });
    await renderWithProviders(<AgencyTeamScreen agencyId={AGENCY.id} />, {
      api,
      translations: [agencyTranslations],
    });
    const user = userEvent.setup();

    expect(await screen.findByText('Refusée')).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText('Courriel ou téléphone'), ' 691111111 ');
    await user.press(screen.getByRole('button', { name: 'Envoyer l’invitation' }));
    await waitFor(() => expect(mock.history.post).toHaveLength(1));
    expect(JSON.parse(mock.history.post[0]?.data as string)).toEqual({ contact: '691111111' });

    await user.press(screen.getByRole('button', { name: 'Annuler l’invitation : 690000000' }));
    expect(await screen.findByText('Invitation annulée.')).toBeOnTheScreen();
  });
});

describe('TechnicianAgencyScreen', () => {
  const render = async (agency: unknown, invitations: unknown[]) => {
    const { api, mock } = setupApi();
    mock.onGet('/my-agency').reply(200, { data: agency });
    mock.onGet('/agency-invitations').reply(200, { data: invitations });
    mock.onPost().reply(200, { message: 'Réponse enregistrée' });
    await renderWithProviders(<TechnicianAgencyScreen onBack={jest.fn()} />, {
      api,
      translations: [agencyTranslations],
    });
    return { mock, user: userEvent.setup() };
  };

  it('accepte une invitation', async () => {
    const { mock, user } = await render(null, [RECEIVED]);
    expect(await screen.findByText('Vous exercez en indépendant')).toBeOnTheScreen();
    await user.press(await screen.findByRole('button', { name: 'Accepter' }));
    expect(await screen.findByText('Réponse enregistrée')).toBeOnTheScreen();
    expect(mock.history.post[0]?.url).toBe('/agency-invitations/i1/accept');
  });

  it('déjà membre, ne propose que le refus', async () => {
    const { mock, user } = await render(myAgency.data, [RECEIVED]);
    expect(await screen.findByRole('button', { name: 'Accepter' })).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Refuser' }));
    await waitFor(() => expect(mock.history.post[0]?.url).toBe('/agency-invitations/i1/decline'));
  });

  it('quitte l’agence après confirmation', async () => {
    const { mock, user } = await render(myAgency.data, []);
    await user.press(await screen.findByRole('button', { name: 'Quitter l’agence' }));
    expect(mock.history.post).toHaveLength(0);
    await user.press(screen.getByRole('button', { name: 'Confirmer' }));
    await waitFor(() => expect(mock.history.post[0]?.url).toBe('/my-agency/leave'));
  });
});
