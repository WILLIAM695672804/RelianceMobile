import { useNavigationContainerRef, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { identifyUser, trackScreen, watchNavigation } from '@/core/monitoring';
import { useSession } from '@/core/session';

/** Circonstances jointes aux erreurs : compte (identifiant interne) et écran affiché. */
export function MonitoringBridge() {
  const id = useSession((state) => state.user?.id ?? null);
  const role = useSession((state) => state.user?.role);
  // Segments et non adresse : `[id]` au lieu de l'identifiant ouvert.
  const screen = `/${useSegments().join('/')}`;

  const container = useNavigationContainerRef();

  useEffect(() => watchNavigation(container), [container]);
  useEffect(() => identifyUser(id === null ? null : { id, role }), [id, role]);
  useEffect(() => trackScreen(screen), [screen]);

  return null;
}
