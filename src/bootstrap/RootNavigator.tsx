import { Stack } from 'expo-router';

import { computeGuards, useSession } from '@/core/session';
import { PROTOTYPE_ENABLED } from '@/prototype/flag';

import { useIntro } from './intro';
import { MonitoringBridge } from './MonitoringBridge';
import { PushBridge } from './PushBridge';
import { RealtimeBridge } from './RealtimeBridge';

/** Navigateur racine : chaque espace n'est accessible que si sa garde est vraie. */
export function RootNavigator() {
  const status = useSession((state) => state.status);
  const user = useSession((state) => state.user);
  const introDone = useIntro((state) => state.done);
  // L'écran de lancement reste affiché jusqu'au terme de son animation.
  const guards = computeGuards({ status: introDone ? status : 'unknown', user });

  if (PROTOTYPE_ENABLED) {
    // Prototype de la refonte : aucune garde de session, données d'exemple.
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="prototype" />
        <Stack.Screen name="legal/[kind]" />
      </Stack>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={guards.isBooting}>
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected guard={guards.isGuest}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={guards.isClient}>
          <Stack.Screen name="client" />
          <Stack.Screen name="(demande)" />
        </Stack.Protected>
        <Stack.Protected guard={guards.isTechnicien}>
          <Stack.Screen name="technicien" />
          <Stack.Screen name="(missions)" />
        </Stack.Protected>
        <Stack.Protected guard={guards.isAgence}>
          <Stack.Screen name="agence" />
          <Stack.Screen name="(agence)" />
        </Stack.Protected>
        <Stack.Protected guard={guards.isMember}>
          <Stack.Screen name="(profil)" />
          <Stack.Screen name="(annuaire)" />
          <Stack.Screen name="(facturation)" />
          <Stack.Screen name="(notifications)" />
          <Stack.Screen name="(messagerie)" />
          <Stack.Screen name="(portefeuille)" />
          <Stack.Screen name="(avis)" />
          <Stack.Screen name="(litiges)" />
          <Stack.Screen name="(planning)" />
          <Stack.Screen name="(social)" />
        </Stack.Protected>
        <Stack.Protected guard={guards.isWebOnly}>
          <Stack.Screen name="web-only" />
        </Stack.Protected>
        {/* Textes légaux : consultables avant comme après la connexion. */}
        <Stack.Screen name="legal/[kind]" />
        {/* Retour de Google ou d'Apple : le lien peut aussi ouvrir l'application à froid. */}
        <Stack.Screen name="social" />
      </Stack>
      <RealtimeBridge />
      <MonitoringBridge />
      <PushBridge ready={introDone} />
    </>
  );
}
