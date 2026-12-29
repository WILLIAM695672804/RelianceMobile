import { renderHook } from '@testing-library/react-native';

import { updateLiveTracking } from '@/core/push';

import { useLiveTracking } from './useLiveTracking';

jest.mock('@/core/push', () => ({ updateLiveTracking: jest.fn() }));

const update = jest.mocked(updateLiveTracking);

describe('useLiveTracking', () => {
  it("suit le trajet, sans réécrire une estimation inchangée, puis s'arrête", async () => {
    const { rerender } = await renderHook(
      ({ status, percent }: { status: string | null; percent: number }) =>
        useLiveTracking('demande', status, 'Paul', { minutes: 9, percent }),
      { initialProps: { status: null, percent: 41 } as { status: string | null; percent: number } },
    );
    expect(update).not.toHaveBeenCalled();

    await rerender({ status: 'en_route', percent: 41 });
    await rerender({ status: 'en_route', percent: 44 });
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'en_route', technician: 'Paul', progress: 40 }),
    );

    await rerender({ status: 'arrived', percent: 100 });
    expect(update).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'arrived', arrivalAt: undefined }),
    );
    await rerender({ status: 'in_progress', percent: 100 });
    expect(update).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'ended' }));
  });
});
