import { currentPause, PAUSE_REASON, pausePayload } from './pause';

const now = new Date(2027, 0, 4, 12, 30, 0);

describe('pause de deux heures', () => {
  it('s’étend de maintenant à deux heures plus tard, en heure locale', () => {
    expect(pausePayload(now)).toEqual({
      startTs: '2027-01-04T12:30:00',
      endTs: '2027-01-04T14:30:00',
      reason: PAUSE_REASON,
    });
  });

  it('reconnaît la pause en cours, telle que le serveur la renvoie', () => {
    const pause = {
      id: 'p',
      reason: PAUSE_REASON,
      start_ts: '2027-01-04T12:30:00.000000Z',
      end_ts: '2027-01-04T14:30:00.000000Z',
    };
    expect(currentPause([pause], now)).toEqual({ id: 'p', until: '14:30' });
    expect(currentPause([pause], new Date(2027, 0, 4, 14, 31))).toBeNull();
    expect(currentPause([{ ...pause, reason: 'Congés' }], now)).toBeNull();
  });
});
