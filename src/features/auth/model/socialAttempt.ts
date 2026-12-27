import { z } from 'zod';

import { readJson, writeJson, type KeyValueStore } from '@/core/storage';

const KEY = 'auth.social.attempt';

const attemptSchema = z.object({
  /** Secret remis par le serveur : sans lui, le code du lien de retour n'ouvre rien. */
  secret: z.string(),
});
export type SocialAttempt = z.infer<typeof attemptSchema>;

export interface SocialAttemptStore {
  save: (attempt: SocialAttempt) => void;
  read: () => SocialAttempt | null;
  clear: () => void;
}

/**
 * Tentative en cours, écrite sur disque : Android peut arrêter l'application pendant que
 * l'utilisateur se trouve dans le navigateur. Le serveur la périme au bout de dix minutes.
 */
export function createSocialAttemptStore(store: KeyValueStore): SocialAttemptStore {
  return {
    save: (attempt) => writeJson(store, KEY, attempt),
    read: () => readJson(store, KEY, attemptSchema),
    clear: () => store.remove(KEY),
  };
}
