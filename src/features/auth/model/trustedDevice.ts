import { createMmkvStore, type KeyValueStore } from '@/core/storage';

let store: KeyValueStore | null = null;
const devices = () => (store ??= createMmkvStore('reliance.device'));
const keyOf = (email: string) => `trusted.${email.trim().toLowerCase()}`;

/**
 * Jeton remis après un premier code 2FA, un par compte : il dispense du code sur ce téléphone.
 * Conservé à la déconnexion, il ne remplace jamais le mot de passe.
 */
export const trustedDevice = {
  read: (email: string): string | undefined => devices().getString(keyOf(email)),
  save: (email: string, token: string): void => devices().set(keyOf(email), token),
};
