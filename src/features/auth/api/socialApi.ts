import type { AxiosInstance } from 'axios';

import { parseResponse } from '@/core/api';
import { toSessionUser, type SessionUser } from '@/core/session';

import {
  socialExchangeSchema,
  socialProvidersSchema,
  socialStartSchema,
  type SocialProvider,
} from '../schemas/socialSchemas';

export interface SocialExchangePayload {
  code: string;
  secret: string;
  two_factor_code?: string;
}

/** `GET /auth/social/providers` : fournisseurs configurés sur le serveur. */
export async function fetchSocialProviders(client: AxiosInstance): Promise<SocialProvider[]> {
  const { data } = await client.get('/auth/social/providers');
  return parseResponse(socialProvidersSchema, data).providers;
}

/** `POST /auth/social/{provider}/start` : page à ouvrir et secret à conserver. */
export async function startSocialSignIn(
  client: AxiosInstance,
  provider: SocialProvider,
  scheme: string,
): Promise<{ url: string; secret: string }> {
  const { data } = await client.post(`/auth/social/${provider}/start`, { scheme });
  return parseResponse(socialStartSchema, data);
}

/** `POST /auth/social/exchange` : ouvre la session d'un compte existant. */
export async function exchangeSocialCode(
  client: AxiosInstance,
  payload: SocialExchangePayload,
): Promise<{ user: SessionUser; created: boolean }> {
  const { data } = await client.post('/auth/social/exchange', payload);
  const { user, created } = parseResponse(socialExchangeSchema, data);
  return { user: toSessionUser(user), created };
}
