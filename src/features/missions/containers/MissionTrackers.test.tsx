import { screen, userEvent } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import activeMission from '@/test/fixtures/missions/active-mission.json';
import clientMission from '@/test/fixtures/missions/client-mission.json';
import { renderWithProviders } from '@/test/render';

import { activeMissionResponseSchema } from '../../matching/schemas/matchingSchemas';
import { missionsTranslations } from '../i18n';
import { clientMissionResponseSchema } from '../schemas/missionSchemas';
import { ClientMissionTracker, TechMissionTracker } from './MissionTrackers';

function setupApi() {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  return { api, mock, translations: [missionsTranslations] };
}

const parse = (extra: object) =>
  clientMissionResponseSchema.parse({ data: { ...clientMission.data, ...extra } }).data!;

describe('suivi miniature', () => {
  it('montre au client l’étape et la distance, ouvre le suivi et la discussion', async () => {
    const { mock, ...options } = setupApi();
    mock.onGet('/position/technician').reply(200, { data: { latitude: 3.86, longitude: 11.51 } });
    const onOpen = jest.fn();
    const onChat = jest.fn();
    await renderWithProviders(
      <ClientMissionTracker
        mission={parse({ job_status: 'en_route' })}
        onOpen={onOpen}
        onChat={onChat}
      />,
      options,
    );

    // Sans itinéraire routier, la distance directe est annoncée comme telle.
    expect(await screen.findByText(/à vol d’oiseau/)).toBeOnTheScreen();
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: /Suivre « Prise murale »/ }));
    expect(onOpen).toHaveBeenCalled();
    await user.press(screen.getByRole('button', { name: 'Écrire à Technicien Démo' }));
    expect(onChat).toHaveBeenCalledWith(clientMission.data.technician.id);
  });

  it('annonce l’attente d’une réponse', async () => {
    const mission = parse({
      job_id: null,
      request: { ...clientMission.data.request, status: 'quoted' },
    });
    await renderWithProviders(
      <ClientMissionTracker mission={mission} onOpen={jest.fn()} onChat={jest.fn()} />,
      setupApi(),
    );
    expect(screen.getByText('En attente du technicien')).toBeOnTheScreen();
  });

  it('mène le technicien à sa mission', async () => {
    const onOpen = jest.fn();
    await renderWithProviders(
      <TechMissionTracker
        mission={activeMissionResponseSchema.parse(activeMission).data!}
        onOpen={onOpen}
      />,
      setupApi(),
    );
    await userEvent.setup().press(screen.getByTestId('suivi-miniature'));
    expect(onOpen).toHaveBeenCalled();
  });
});
