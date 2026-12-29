import { requireOptionalNativeModule } from 'expo';

export interface LiveTrackingState {
  requestId: string;
  status: 'en_route' | 'arrived' | 'ended';
  technician?: string;
  /** Heure d'arrivée estimée, en millisecondes. */
  arrivalAt?: number;
  /** Avancement du trajet, de 0 à 100. */
  progress?: number;
}

export interface LaunchLink {
  requestId: string;
  /** Date de la notification : reconnaît un lien qu'Android redonne en recréant l'application. */
  at: string;
  /** Lien reçu à l'instant, sans doute possible. */
  fresh: boolean;
}

interface NativeLiveTracking {
  update(state: string): Promise<boolean>;
  clearAll(): Promise<void>;
  takeLaunchLink(): LaunchLink | null;
}

// Android seulement ; absent d'une version installée avant son ajout.
const native = () => requireOptionalNativeModule<NativeLiveTracking>('RelianceLiveTracking');

/**
 * Suivi permanent dans la barre d'état, l'écran verrouillé et la Now Bar. Application fermée, le
 * serveur actualise la même notification par Firebase (`modules/live-tracking`).
 */
export function updateLiveTracking(state: LiveTrackingState): void {
  native()
    ?.update(JSON.stringify(state))
    .catch(() => undefined);
}

export async function clearLiveTracking(): Promise<void> {
  await native()?.clearAll();
}

/** Suivi en direct dont le toucher vient d'ouvrir l'application ; rendu une seule fois. */
export const takeLaunchLink = (): LaunchLink | null => native()?.takeLaunchLink() ?? null;
