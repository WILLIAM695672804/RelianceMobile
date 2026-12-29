import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** Canaux Android, nommés par le serveur dans chaque message (`channelId`). */
export type PushChannels = Record<'missions' | 'messages', string>;

export interface OpenedNotification {
  title: string;
  body: string;
  payload: Record<string, unknown>;
}

/** iPhone : exige un compte développeur Apple, non prévu à ce stade (ADR 0011). */
export const pushSupported = (): boolean =>
  Platform.OS === 'android' && requireOptionalNativeModule('ExpoPushTokenManager') !== null;

// Chargement différé : le module lèverait une erreur dans une version installée avant son ajout.
const native = () => require('expo-notifications') as typeof import('expo-notifications');

/** Crée les canaux Android ; l'affichage revient à `modules/live-tracking`. */
export async function preparePush(channels: PushChannels): Promise<void> {
  const notifications = native();
  for (const [id, name] of Object.entries(channels)) {
    await notifications.setNotificationChannelAsync(id, {
      name,
      importance: notifications.AndroidImportance.HIGH,
    });
  }
}

/**
 * Jeton Firebase de ce téléphone, après accord de l'utilisateur. `null` s'il refuse, ou si la version
 * installée a été compilée sans `google-services.json`.
 */
export async function requestPushToken(): Promise<string | null> {
  const notifications = native();
  const current = await notifications.getPermissionsAsync();
  const granted =
    current.granted ||
    (current.canAskAgain && (await notifications.requestPermissionsAsync()).granted);
  if (!granted) return null;
  try {
    return String((await notifications.getDevicePushTokenAsync()).data);
  } catch {
    return null;
  }
}

/** Alerte touchée, y compris celle qui vient d'ouvrir l'application. Renvoie l'arrêt de l'écoute. */
export function onNotificationOpened(open: (notification: OpenedNotification) => void): () => void {
  const notifications = native();
  type Response = NonNullable<ReturnType<typeof notifications.getLastNotificationResponse>>;
  const handle = ({ notification }: Response) => {
    notifications.clearLastNotificationResponse();
    const { title, body, data } = notification.request.content;
    open({ title: title ?? '', body: body ?? '', payload: data ?? {} });
  };
  const last = notifications.getLastNotificationResponse();
  if (last) handle(last);
  const subscription = notifications.addNotificationResponseReceivedListener(handle);
  return () => subscription.remove();
}

/** À la déconnexion : les alertes affichées appartiennent au compte qui se ferme. */
export async function dismissNotifications(): Promise<void> {
  if (pushSupported()) await native().dismissAllNotificationsAsync();
}
