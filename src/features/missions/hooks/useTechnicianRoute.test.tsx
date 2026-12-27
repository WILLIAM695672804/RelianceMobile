import { renderHook, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import { createTestProviders } from '@/test/render';

import { useTechnicianRoute } from './useTechnicianRoute';

const start = { latitude: 38.5, longitude: -120.2 };
const payload = {
  data: {
    provider: 'osrm',
    polyline: '_p~iF~ps|U_ulLnnqC',
    distance_meters: 6_000,
    duration_seconds: 1_200,
    computed_at: '2026-12-26T12:00:00Z',
  },
};

async function setup(enabled: boolean) {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onGet('/jobs/j1/route').reply(200, payload);
  const hook = await renderHook(
    ({ at }: { at: typeof start }) => useTechnicianRoute('j1', at, enabled),
    { wrapper: createTestProviders({ api }).TestProviders, initialProps: { at: start } },
  );
  return { mock, ...hook };
}

describe('useTechnicianRoute', () => {
  it('actualise l’arrivée au fil des positions sans nouvel appel', async () => {
    const { mock, result, rerender } = await setup(true);
    await waitFor(() => expect(result.current).toMatchObject({ minutes: 20, kilometres: 6 }));

    await rerender({ at: { latitude: 39.6, longitude: -120.575 } });
    expect(result.current!.minutes).toBeGreaterThanOrEqual(10);
    expect(result.current!.minutes).toBeLessThanOrEqual(11);
    expect(mock.history.get).toHaveLength(1);
  });

  it('n’appelle rien hors trajet', async () => {
    const { mock, result } = await setup(false);
    expect(result.current).toBeNull();
    expect(mock.history.get).toHaveLength(0);
  });
});
