import { act, waitFor } from '@testing-library/react-native';
import MockAdapter from 'axios-mock-adapter';
import axios from 'axios';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';

import { takeLaunchLink } from '@/core/push';
import { createSessionStore } from '@/core/session';
import { buildSessionUser } from '@/test/fixtures/users';
import { renderWithProviders } from '@/test/render';

import { PushBridge } from './PushBridge';
import { forgetPhone, registerPhone } from './pushRegistration';

let mockSegments: string[] = ['client'];
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), navigate: jest.fn() },
  useSegments: () => mockSegments,
}));
jest.mock('@/core/push', () => ({
  ...jest.requireActual('@/core/push'),
  pushSupported: () => true,
  takeLaunchLink: jest.fn(() => null),
}));

const REQUEST_ID = 'd9416da5-0000-4000-8000-000000000001';

function backend() {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onPost('/push-tokens').reply(200, { message: 'ok', data: { id: 'jeton-1' } });
  mock.onDelete('/push-tokens/jeton-1').reply(200, { message: 'ok' });
  mock.onPost(/read$/).reply(200, { message: 'lue' });
  return { api, mock };
}

async function setup(ready = true) {
  const { api, mock } = backend();
  const sessionStore = createSessionStore();
  sessionStore.getState().setAuthenticated(buildSessionUser('client'));
  await renderWithProviders(<PushBridge ready={ready} />, { api, sessionStore });
  return mock;
}

describe('alertes du téléphone', () => {
  beforeEach(() => jest.clearAllMocks());

  it('rouvre le suivi touché, mais pas un ancien lien redonné par Android', async () => {
    jest.mocked(takeLaunchLink).mockReturnValue({ requestId: 'demande-1', at: '17', fresh: false });
    await setup();
    expect(router.navigate).toHaveBeenCalledWith({
      pathname: '/client/suivi',
      params: { requestId: 'demande-1' },
    });
    await setup();
    expect(router.navigate).toHaveBeenCalledTimes(1);

    jest.mocked(takeLaunchLink).mockReturnValue({ requestId: 'demande-1', at: '17', fresh: true });
    await setup();
    expect(router.navigate).toHaveBeenCalledTimes(2);
    jest.mocked(takeLaunchLink).mockReturnValue(null);
  });

  it('rattache le téléphone au compte connecté', async () => {
    const mock = await setup();
    await waitFor(() => expect(mock.history.post).toHaveLength(1));
    expect(JSON.parse(mock.history.post[0]!.data as string)).toEqual({
      token: 'jeton-telephone',
      provider: 'fcm',
      device_type: 'android',
    });
  });

  it("ouvre l'écran concerné au toucher d'une alerte", async () => {
    await setup();
    const listener = jest.mocked(Notifications.addNotificationResponseReceivedListener).mock
      .calls[0]![0];
    await act(async () =>
      listener({
        notification: {
          request: { content: { data: { type: 'job_status', request_id: REQUEST_ID } } },
        },
      } as never),
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/requests/[id]',
      params: { id: REQUEST_ID },
    });
  });

  it("attend la fin de l'écran de lancement", async () => {
    await setup(false);
    expect(Notifications.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
  });

  it("attend l'arrivée dans l'espace du rôle", async () => {
    mockSegments = [];
    await setup();
    mockSegments = ['client'];
    expect(Notifications.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
  });

  it("n'enregistre rien si l'autorisation est refusée", async () => {
    jest
      .mocked(Notifications.getPermissionsAsync)
      .mockResolvedValueOnce({ granted: false, canAskAgain: false } as never);
    const { api, mock } = backend();
    await registerPhone(api);
    expect(mock.history.post).toHaveLength(0);
  });

  it('oublie le téléphone à la déconnexion', async () => {
    const { api, mock } = backend();
    await registerPhone(api);
    await forgetPhone(api);
    await forgetPhone(api);
    expect(mock.history.delete).toHaveLength(1);
  });
});
