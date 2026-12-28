import { requireOptionalNativeModule } from 'expo';
import { useTranslation } from 'react-i18next';

import { AppError } from '@/core/errors';
import { createMmkvStore, type KeyValueStore } from '@/core/storage';

const KEY = 'payments.deviceLock';

let store: KeyValueStore | null = null;
const preferences = () => (store ??= createMmkvStore('reliance.preferences'));

/** Module natif : une version installée avant son ajout ne le contient pas. */
export const canLockPayments = (): boolean =>
  requireOptionalNativeModule('ExpoLocalAuthentication') !== null;

// Chargement différé : importé d'emblée, le module lèverait une erreur là où il est absent.
const deviceAuth = () =>
  require('expo-local-authentication') as typeof import('expo-local-authentication');

/** Réglage facultatif, propre à ce téléphone et désactivé par défaut. */
export const isPaymentLockEnabled = (): boolean =>
  canLockPayments() && preferences().getString(KEY) === 'on';

export type DeviceCheck = 'confirmed' | 'refused' | 'unavailable';

/** Empreinte ou visage ; à défaut, code de verrouillage du téléphone. */
export async function checkDeviceOwner(
  promptMessage: string,
  cancel: string,
): Promise<DeviceCheck> {
  const { authenticateAsync, getEnrolledLevelAsync, SecurityLevel } = deviceAuth();
  if ((await getEnrolledLevelAsync()) === SecurityLevel.NONE) return 'unavailable';
  const result = await authenticateAsync({ promptMessage, cancelLabel: cancel });
  return result.success ? 'confirmed' : 'refused';
}

/** Activer comme désactiver exige l'accord du propriétaire du téléphone. */
export async function setPaymentLock(
  enabled: boolean,
  prompt: string,
  cancel: string,
): Promise<DeviceCheck> {
  const check = await checkDeviceOwner(prompt, cancel);
  // Plus aucun verrouillage sur le téléphone : le réglage n'a plus d'objet, il se retire librement.
  if (check === 'confirmed' || (check === 'unavailable' && !enabled)) {
    if (enabled) preferences().set(KEY, 'on');
    else preferences().remove(KEY);
  }
  return check;
}

/**
 * Confirmation à demander juste avant d'engager un paiement. Sans effet si le réglage est
 * désactivé ; lève `paymentNotConfirmed` si l'utilisateur renonce ou n'est pas reconnu.
 */
export function usePaymentGuard(): () => Promise<void> {
  const { t } = useTranslation();
  return async () => {
    if (!isPaymentLockEnabled()) return;
    const check = await checkDeviceOwner(
      t('common:paymentLock.prompt'),
      t('common:actions.cancel'),
    );
    if (check === 'refused') throw new AppError({ kind: 'paymentNotConfirmed' });
  };
}
