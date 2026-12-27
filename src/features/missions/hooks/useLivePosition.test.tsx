import { act, renderHook, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import * as Location from 'expo-location';

import { createTestProviders } from '@/test/render';

import { useLivePosition } from './useLivePosition';

describe('useLivePosition', () => {
  it('transmet chaque déplacement, puis cesse le suivi avec la mission', async () => {
    const api = axios.create({ baseURL: 'http://api.test/api/v1' });
    const mock = new MockAdapter(api);
    mock.onPost('/position/update').reply(200, { status: 'ok' });
    const remove = jest.fn();
    let move: Location.LocationCallback = () => undefined;
    jest.mocked(Location.watchPositionAsync).mockImplementationOnce(async (_options, callback) => {
      move = callback;
      return { remove };
    });
    const { result, rerender } = await renderHook(
      ({ active }: { active: boolean }) => useLivePosition(active),
      { wrapper: createTestProviders({ api }).TestProviders, initialProps: { active: true } },
    );
    await waitFor(() => expect(Location.watchPositionAsync).toHaveBeenCalledTimes(1));

    await act(async () =>
      move({ coords: { latitude: 3.9, longitude: 11.5 } } as Location.LocationObject),
    );
    await waitFor(() => expect(result.current.status).toBe('sharing'));
    expect(JSON.parse(mock.history.post[0]!.data)).toMatchObject({ latitude: 3.9 });

    await rerender({ active: false });
    expect(result.current.status).toBe('off');
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
