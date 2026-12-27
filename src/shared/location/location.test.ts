import * as Location from 'expo-location';
import { Linking } from 'react-native';

import { geocodeAddress, locateDevice, openAppSettings } from './location';

describe('location', () => {
  it('locateDevice renvoie la position et une adresse lisible', async () => {
    await expect(locateDevice()).resolves.toEqual({
      status: 'located',
      place: {
        latitude: 3.848,
        longitude: 11.5021,
        label: 'Rue de la démonstration, Yaoundé',
        city: 'Yaoundé',
      },
    });
    expect(Location.getCurrentPositionAsync).toHaveBeenCalledWith({
      accuracy: Location.Accuracy.Balanced,
    });
  });

  it('locateDevice signale le refus d’autorisation', async () => {
    jest
      .mocked(Location.requestForegroundPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as Location.LocationPermissionResponse);

    await expect(locateDevice()).resolves.toEqual({ status: 'denied' });
  });

  it('locateDevice signale une position indisponible', async () => {
    jest
      .mocked(Location.getCurrentPositionAsync)
      .mockRejectedValueOnce(new Error('Location services are disabled'));

    await expect(locateDevice()).resolves.toEqual({ status: 'unavailable' });
  });

  it('se replie sur la dernière position connue si le GPS échoue', async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockRejectedValueOnce(new Error('GPS'));
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValueOnce({
      coords: { latitude: 4, longitude: 9 },
    } as Location.LocationObject);

    await expect(locateDevice()).resolves.toMatchObject({
      status: 'located',
      place: { latitude: 4, longitude: 9 },
    });
  });

  it('n’attend pas indéfiniment un GPS muet', async () => {
    jest.useFakeTimers();
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValueOnce(new Promise(() => {}));
    const result = locateDevice();
    await jest.advanceTimersByTimeAsync(12_000);
    await expect(result).resolves.toEqual({ status: 'unavailable' });
    jest.useRealTimers();
  });

  it('locateDevice conserve la position si le géocodage inverse échoue', async () => {
    jest.mocked(Location.reverseGeocodeAsync).mockRejectedValueOnce(new Error('indisponible'));

    await expect(locateDevice()).resolves.toEqual({
      status: 'located',
      place: { latitude: 3.848, longitude: 11.5021, label: null, city: null },
    });
  });

  it('geocodeAddress convertit une adresse saisie', async () => {
    await expect(geocodeAddress('  Akwa, Douala ')).resolves.toEqual({
      latitude: 4.0511,
      longitude: 9.7679,
      label: 'Akwa, Douala',
      city: 'Yaoundé',
    });
  });

  it('geocodeAddress renvoie null pour une adresse vide, inconnue ou en erreur', async () => {
    await expect(geocodeAddress('   ')).resolves.toBeNull();
    jest.mocked(Location.geocodeAsync).mockResolvedValueOnce([]);
    await expect(geocodeAddress('Nulle part')).resolves.toBeNull();
    jest.mocked(Location.geocodeAsync).mockRejectedValueOnce(new Error('Geocoder indisponible'));
    await expect(geocodeAddress('Akwa')).resolves.toBeNull();
  });

  it('openAppSettings ouvre les réglages de l’application', () => {
    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);

    openAppSettings();

    expect(openSettings).toHaveBeenCalledTimes(1);
    openSettings.mockRestore();
  });
});
