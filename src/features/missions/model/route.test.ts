import { decodePolyline, progressOnRoute } from './route';

describe('decodePolyline', () => {
  it('décode l’exemple de référence de Google et tolère une chaîne tronquée', () => {
    expect(decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
      { latitude: 38.5, longitude: -120.2 },
      { latitude: 40.7, longitude: -120.95 },
      { latitude: 43.252, longitude: -126.453 },
    ]);
    expect(decodePolyline('_p~iF')).toEqual([]);
  });
});

describe('progressOnRoute', () => {
  const path = [
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 0.01 },
    { latitude: 0, longitude: 0.04 },
  ];

  it('retranche la part parcourue et ne garde que le tracé restant', () => {
    const at = { latitude: 0.0001, longitude: 0.02 };
    const progress = progressOnRoute(path, at);
    expect(progress.offRoute).toBe(false);
    expect(progress.remaining).toBeCloseTo(0.5);
    expect(progress.path).toEqual([at, path[2]]);
  });

  it('signale un écart au tracé', () => {
    const progress = progressOnRoute(path, { latitude: 0.005, longitude: 0.02 });
    expect(progress.offRoute).toBe(true);
    expect(progress.path).toEqual(path);
  });
});
