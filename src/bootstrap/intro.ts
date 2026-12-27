import { create } from 'zustand';

interface IntroState {
  /** L'animation de démarrage a été jouée jusqu'au bout depuis l'ouverture de l'application. */
  done: boolean;
  finish: () => void;
}

/** Terme de l'animation de démarrage, attendu par le navigateur racine. */
export const useIntro = create<IntroState>((set) => ({
  done: false,
  finish: () => set({ done: true }),
}));
