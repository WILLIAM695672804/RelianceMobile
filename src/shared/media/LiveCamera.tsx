import { requireOptionalNativeModule } from 'expo';
import * as ImagePicker from 'expo-image-picker';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';

import type { UploadFile } from '@/core/api';

import { toUploadFile } from './pickImage';

export type LiveCameraState = 'starting' | 'ready' | 'denied' | 'failed';

export interface LiveCameraHandle {
  take(): Promise<UploadFile>;
}

export interface LiveCameraProps {
  /** Objectif frontal (selfie). */
  front?: boolean;
  onState: (state: LiveCameraState) => void;
}

/** Module natif : absent d'une version installée avant son ajout, l'appareil du système prend le relais. */
export const canUseLiveCamera = (): boolean => requireOptionalNativeModule('ExpoCamera') !== null;

/**
 * Aperçu de l'appareil photo dans l'écran même : l'application n'est jamais quittée, et aucun retour
 * d'une autre application ne peut se perdre.
 */
export const LiveCamera = forwardRef<LiveCameraHandle, LiveCameraProps>(function LiveCamera(
  { front = false, onState },
  ref,
) {
  // Chargement différé : importé d'emblée, le module lèverait une erreur là où il est absent.
  const { CameraView } = require('expo-camera') as typeof import('expo-camera');
  const camera = useRef<InstanceType<typeof CameraView>>(null);
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    let mounted = true;
    const settle = ({ granted: allowed }: { granted: boolean }) => {
      if (!mounted) return;
      setGranted(allowed);
      onState(allowed ? 'starting' : 'denied');
    };
    const fail = () => mounted && onState('failed');
    ImagePicker.requestCameraPermissionsAsync().then(settle, fail);
    // Retour des réglages du téléphone : l'autorisation a pu y être accordée.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') return;
      ImagePicker.getCameraPermissionsAsync().then((permission) => {
        if (mounted && permission.granted) setGranted(true);
      }, fail);
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [onState]);

  useImperativeHandle(ref, () => ({
    async take() {
      const picture = await camera.current?.takePictureAsync({ quality: 0.6 });
      if (!picture) throw new Error('Aucune image rendue par l’appareil photo.');
      return toUploadFile({ uri: picture.uri });
    },
  }));

  return granted ? (
    <CameraView
      ref={camera}
      style={StyleSheet.absoluteFill}
      facing={front ? 'front' : 'back'}
      animateShutter={false}
      onCameraReady={() => onState('ready')}
      onMountError={() => onState('failed')}
    />
  ) : null;
});
