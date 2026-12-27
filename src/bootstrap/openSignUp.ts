import { Linking } from 'react-native';

import { appEnv } from '@/core/config';

/** Les comptes se créent uniquement sur le site : page de choix entre client, technicien et agence. */
export const signUpUrl = appEnv.webUrl ? `${appEnv.webUrl}/devenir-membre` : null;

export function openSignUp(): void {
  if (signUpUrl) void Linking.openURL(signUpUrl);
}
