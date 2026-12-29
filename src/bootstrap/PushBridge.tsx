import { router, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { useApiClient } from '@/core/api';
import { reportError } from '@/core/monitoring';
import { onNotificationOpened, preparePush, pushSupported, takeLaunchLink } from '@/core/push';
import { useSession } from '@/core/session';
import { notificationTarget, useMarkNotificationRead } from '@/features/notifications';

import { claimLaunchLink, registerPhone } from './pushRegistration';
import { hrefForTarget } from './screens/NotificationsRoute';

/** Suivi en direct touché application fermée : le routeur a écarté ce lien, session non rouverte. */
function openLaunchLink(): void {
  const link = takeLaunchLink();
  if (!link || (!claimLaunchLink(link.at) && !link.fresh)) return;
  router.navigate({ pathname: '/client/suivi', params: { requestId: link.requestId } });
}

/** Alertes du téléphone : rattachement au compte, puis ouverture de l'écran concerné. */
function ActivePushBridge() {
  const { t } = useTranslation();
  const api = useApiClient();
  const role = useSession((state) => state.user?.role ?? null);
  const { mutate: markRead } = useMarkNotificationRead();

  useEffect(() => {
    preparePush({
      missions: t('notifications:channels.missions'),
      messages: t('notifications:channels.messages'),
    })
      .then(() => registerPhone(api))
      .catch(reportError);
  }, [api, t]);

  useEffect(() => {
    let alertOpened = false;
    const stop = onNotificationOpened(({ payload }) => {
      alertOpened = true;
      const id = payload.notification_id;
      if (typeof id === 'string') markRead(id);
      const member = role === 'client' || role === 'technicien' || role === 'agence';
      const target = notificationTarget({ payload }, member ? role : null);
      router.push(target ? hrefForTarget(target, role) : '/notifications');
    });
    // L'alerte qui vient d'ouvrir l'application prime sur un lien antérieur.
    if (role === 'client' && !alertOpened) openLaunchLink();
    return stop;
  }, [markRead, role]);

  return null;
}

/** Actif une fois la session ouverte et l'écran de lancement passé. */
export function PushBridge({ ready }: { ready: boolean }) {
  const userId = useSession((state) => (state.status === 'authenticated' ? state.user?.id : null));
  // Avant l'arrivée dans l'espace du rôle, l'accueil écraserait l'écran demandé.
  const space = useSegments()[0];
  const landed = space !== undefined && space !== '(auth)';
  return ready && landed && userId && pushSupported() ? <ActivePushBridge key={userId} /> : null;
}
