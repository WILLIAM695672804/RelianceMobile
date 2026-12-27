import { router, useLocalSearchParams, type Href } from 'expo-router';
import { useEffect, useState } from 'react';

import { useIntro } from '@/bootstrap/intro';
import { socialAuth } from '@/bootstrap/instance';
import { useSession, type Role } from '@/core/session';
import { SocialCallbackContainer } from '@/features/auth';

const HOME: Partial<Record<Role, Href>> = {
  client: '/client',
  technicien: '/technicien',
  agence: '/agence',
};

/** Retour de Google ou d'Apple (`reliance://social?code=…`), accessible quelle que soit la session. */
export default function SocialRoute() {
  const { code, error } = useLocalSearchParams<{ code?: string; error?: string }>();
  const status = useSession((state) => state.status);
  const role = useSession((state) => state.user?.role);
  const finishIntro = useIntro((state) => state.finish);
  const introDone = useIntro((state) => state.done);
  const [leaving, setLeaving] = useState(false);

  // L'espace du rôle n'existe dans le navigateur qu'une fois la garde réévaluée.
  useEffect(() => {
    if (!leaving || !introDone || !role) return;
    const timer = setTimeout(() => router.replace(HOME[role] ?? ('/web-only' as Href)), 0);
    return () => clearTimeout(timer);
  }, [leaving, introDone, role]);

  return (
    <SocialCallbackContainer
      key={code ?? error ?? 'vide'}
      social={socialAuth}
      code={code}
      error={error}
      onSignedIn={() => {
        finishIntro();
        setLeaving(true);
      }}
      onAbort={() => {
        if (role) {
          finishIntro();
          setLeaving(true);
        } else if (status === 'unknown') {
          // Ouverture à froid par le lien : l'écran de lancement restaure la session.
          router.replace('/');
        } else {
          router.dismissTo('/login');
        }
      }}
    />
  );
}
