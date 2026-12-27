import { useEffect, useRef, useState } from 'react';

import { useApiClient } from '@/core/api';
import { watchDevice, type Coordinates } from '@/shared/location';

import { shareMyPosition } from '../api/missionsApi';

/** À l'arrêt, la position est renvoyée à cette cadence : le serveur l'oublie après cinq minutes. */
export const HEARTBEAT_MS = 30_000;

export type LivePositionStatus = 'off' | 'searching' | 'sharing' | 'denied' | 'unavailable';

/**
 * Transmet la position du technicien au client pendant la mission : à chaque déplacement, puis
 * toutes les trente secondes. Le suivi s'interrompt lorsque l'application passe en arrière-plan.
 */
export function useLivePosition(active: boolean): {
  status: LivePositionStatus;
  position: Coordinates | null;
} {
  const api = useApiClient();
  const last = useRef<Coordinates | null>(null);
  const [position, setPosition] = useState<Coordinates | null>(null);
  const [status, setStatus] = useState<LivePositionStatus>('searching');

  useEffect(() => {
    if (!active) return undefined;
    let ended = false;
    let stop: (() => void) | null = null;

    const send = (point: Coordinates) =>
      shareMyPosition(api, point).then(
        () => {
          if (!ended) setStatus('sharing');
        },
        // Réseau absent : la prochaine position ou la prochaine échéance retentera l'envoi.
        () => {
          if (!ended) setStatus('searching');
        },
      );

    void watchDevice((point) => {
      if (ended) return;
      last.current = point;
      setPosition(point);
      void send(point);
    }).then((result) => {
      if (result.status !== 'watching') {
        if (!ended) setStatus(result.status);
      } else if (ended) result.stop();
      else stop = result.stop;
    });
    const timer = setInterval(() => {
      if (last.current) void send(last.current);
    }, HEARTBEAT_MS);

    return () => {
      ended = true;
      stop?.();
      clearInterval(timer);
    };
  }, [active, api]);

  return active ? { status, position } : { status: 'off', position: null };
}
