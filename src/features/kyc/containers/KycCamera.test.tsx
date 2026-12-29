import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import * as ImagePicker from 'expo-image-picker';

import kycUploaded from '@/test/fixtures/kyc/kyc-uploaded.json';
import { renderWithProviders } from '@/test/render';

import { kycTranslations } from '../i18n';
import { KycContainer } from './KycContainer';

const mockTake = jest.fn();
let mockProps: { facing?: string; onCameraReady: () => void; onMountError: () => void };

jest.mock('expo', () => ({
  ...jest.requireActual('expo'),
  requireOptionalNativeModule: (name: string) => (name === 'ExpoCamera' ? {} : null),
}));
jest.mock('expo-camera', () => {
  const { forwardRef, useImperativeHandle } = require('react');
  return {
    CameraView: forwardRef(function CameraView(props: typeof mockProps, ref: unknown) {
      mockProps = props;
      useImperativeHandle(ref, () => ({ takePictureAsync: mockTake }));
      return null;
    }),
  };
});

async function openCapture() {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onGet('/auth/kyc/mine').reply(200, []);
  mock.onPost('/auth/kyc/upload').reply(200, kycUploaded);
  await renderWithProviders(<KycContainer onBack={jest.fn()} onDone={jest.fn()} />, {
    api,
    translations: [kycTranslations],
  });
  const user = userEvent.setup();
  await user.press(await screen.findByRole('button', { name: 'Passeport' }));
  return { mock, user };
}

const shutter = () => screen.getByRole('button', { name: /Prendre/ });
const ready = async () => {
  await waitFor(() => expect(mockProps).toBeDefined());
  await act(async () => mockProps.onCameraReady());
};

describe('appareil photo du KYC', () => {
  beforeEach(() => jest.clearAllMocks());

  it('photographie dans l’écran, plusieurs fois de suite, sans ouvrir une autre application', async () => {
    mockTake.mockResolvedValue({ uri: 'file:///cache/doc.jpg', width: 1, height: 1 });
    const { mock, user } = await openCapture();
    expect(shutter()).toBeDisabled();
    await ready();

    for (let essai = 0; essai < 3; essai += 1) {
      await user.press(shutter());
      await user.press(await screen.findByRole('button', { name: 'Reprendre' }));
      await ready();
    }
    await user.press(shutter());
    await user.press(await screen.findByRole('button', { name: 'Utiliser' }));
    await waitFor(() => expect(mock.history.post).toHaveLength(1));

    await screen.findByRole('button', { name: 'Prendre le selfie' });
    expect(mockProps.facing).toBe('front');
    expect(mockTake).toHaveBeenCalledTimes(4);
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });

  it('signale un échec et permet de réessayer', async () => {
    mockTake.mockRejectedValueOnce(new Error('occupé'));
    const { user } = await openCapture();
    await ready();
    await user.press(shutter());
    expect(await screen.findByText(/n’a pas pu être prise/)).toBeOnTheScreen();
    expect(shutter()).toBeEnabled();
  });

  it('se replie sur l’appareil du système si l’aperçu échoue', async () => {
    const { user } = await openCapture();
    await waitFor(() => expect(mockProps).toBeDefined());
    await act(async () => mockProps.onMountError());
    await user.press(shutter());
    expect(ImagePicker.launchCameraAsync).toHaveBeenCalledTimes(1);
  });

  it('propose les réglages si l’autorisation est refusée', async () => {
    jest
      .mocked(ImagePicker.requestCameraPermissionsAsync)
      .mockResolvedValueOnce({ granted: false } as ImagePicker.CameraPermissionResponse);
    await openCapture();
    expect(await screen.findByText(/Autorisation refusée/)).toBeOnTheScreen();
  });
});
