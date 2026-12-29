import type { AxiosInstance } from 'axios';

import { clearLiveTracking, dismissNotifications, requestPushToken } from '@/core/push';
import { createMmkvStore, type KeyValueStore } from '@/core/storage';
import { registerPushToken, removePushToken } from '@/features/notifications';

const KEY = 'push.tokenId';
const LINK_KEY = 'push.launchLink';

let store: KeyValueStore | null = null;
const preferences = () => (store ??= createMmkvStore('reliance.preferences'));

/** Rattache ce téléphone au compte connecté ; demande l'autorisation d'Android la première fois. */
export async function registerPhone(api: AxiosInstance): Promise<void> {
  const token = await requestPushToken();
  if (token) preferences().set(KEY, await registerPushToken(api, token));
}

/** Avant la déconnexion : ce téléphone ne doit plus recevoir les alertes du compte. */
export async function forgetPhone(api: AxiosInstance): Promise<void> {
  const id = preferences().getString(KEY);
  await Promise.allSettled([
    id ? removePushToken(api, id) : undefined,
    dismissNotifications(),
    clearLiveTracking(),
  ]);
  preferences().remove(KEY);
}

/** Vrai la première fois que ce lien de suivi est présenté. */
export function claimLaunchLink(at: string): boolean {
  if (preferences().getString(LINK_KEY) === at) return false;
  preferences().set(LINK_KEY, at);
  return true;
}
