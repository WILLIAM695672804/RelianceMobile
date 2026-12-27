import { router } from 'expo-router';

/** Ouvre les conditions d'utilisation ou la politique de confidentialité. */
export function openLegal(kind: 'terms' | 'privacy') {
  router.push({
    pathname: '/legal/[kind]',
    params: { kind: kind === 'privacy' ? 'confidentialite' : 'cgu' },
  });
}
