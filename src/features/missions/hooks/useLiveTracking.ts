import { useEffect } from 'react';

import { updateLiveTracking } from '@/core/push';

import type { TechnicianRoute } from './useTechnicianRoute';

/**
 * Tient à jour le suivi de la barre d'état tant que cet écran est ouvert ; le serveur prend le relais
 * par Firebase. N'écrit que si l'étape, les minutes ou l'avancement (par dizaine) changent.
 */
export function useLiveTracking(
  requestId: string | undefined,
  status: string | null,
  technician: string | undefined,
  route: Pick<TechnicianRoute, 'minutes' | 'percent'> | null,
): void {
  const step = status === 'en_route' || status === 'arrived' ? status : status ? 'ended' : null;
  const minutes = step === 'en_route' ? route?.minutes : undefined;
  const progress = step === 'en_route' && route ? Math.floor(route.percent / 10) * 10 : undefined;

  useEffect(() => {
    if (!requestId || !step) return;
    updateLiveTracking({
      requestId,
      status: step,
      technician,
      arrivalAt: minutes === undefined ? undefined : Date.now() + minutes * 60_000,
      progress,
    });
  }, [requestId, step, technician, minutes, progress]);
}
