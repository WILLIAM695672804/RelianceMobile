import type { AxiosInstance } from 'axios';
import { z } from 'zod';

import { parseResponse } from '@/core/api';
import { apiUserSchema, toSessionUser, type ApiUser, type SessionUser } from '@/core/session';

import {
  loginResponseSchema,
  messageResponseSchema,
  twoFactorSetupSchema,
} from '../schemas/authSchemas';

export interface LoginPayload {
  email: string;
  password: string;
  /** Code TOTP, requis lorsque la 2FA est active. */
  code?: string;
  /** Appareil déjà vérifié : dispense du code. */
  device_token?: string;
  /** « Rester connecté » ; vrai par défaut. */
  remember?: boolean;
}

export interface ResetPasswordPayload {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export type TwoFactorSetup = z.infer<typeof twoFactorSetupSchema>;

const accountResponseSchema = z.object({ user: apiUserSchema });

const postMessage = async (client: AxiosInstance, url: string, body?: object): Promise<string> => {
  const { data } = await client.post(url, body);
  return parseResponse(messageResponseSchema, data).message;
};

/**
 * `POST /auth/login` : ouvre la session (cookie) et renvoie l'utilisateur. `remember` (vrai
 * par défaut) fait poser le cookie « se souvenir de moi » : une seule connexion suffit.
 */
export async function login(
  client: AxiosInstance,
  payload: LoginPayload,
  onDeviceToken?: (token: string) => void,
): Promise<SessionUser> {
  const { data } = await client.post('/auth/login', {
    remember: true,
    wants_device_token: true,
    ...payload,
  });
  const { user, device_token: token } = parseResponse(loginResponseSchema, data);
  if (token) onDeviceToken?.(token);
  return toSessionUser(user);
}

/** `GET /auth/me` : utilisateur complet (écran compte, état 2FA). */
export async function fetchAccount(client: AxiosInstance): Promise<ApiUser> {
  const { data } = await client.get('/auth/me');
  return parseResponse(accountResponseSchema, data).user;
}

const setupSchema = z.object({ requires_2fa_setup: z.boolean().optional() });

/** `GET /auth/me` : la 2FA doit-elle être activée avant toute opération financière ? */
export async function fetchTwoFactorSetupRequired(client: AxiosInstance): Promise<boolean> {
  const { data } = await client.get('/auth/me');
  return parseResponse(setupSchema, data).requires_2fa_setup === true;
}

/** `POST /auth/forgot-password`. */
export const forgotPassword = (client: AxiosInstance, email: string) =>
  postMessage(client, '/auth/forgot-password', { email });

/** `POST /auth/reset-password`. */
export const resetPassword = (client: AxiosInstance, payload: ResetPasswordPayload) =>
  postMessage(client, '/auth/reset-password', payload);

/** `POST /auth/email/verification-notification`. */
export const resendVerification = (client: AxiosInstance) =>
  postMessage(client, '/auth/email/verification-notification');

/** `POST /auth/2fa/generate` : secret et QR code SVG. */
export async function generateTwoFactor(client: AxiosInstance): Promise<TwoFactorSetup> {
  const { data } = await client.post('/auth/2fa/generate');
  return parseResponse(twoFactorSetupSchema, data);
}

/** `POST /auth/2fa/enable` : l'appareil qui active la 2FA est aussitôt reconnu. */
export async function enableTwoFactor(
  client: AxiosInstance,
  code: string,
  onDeviceToken?: (token: string) => void,
): Promise<string> {
  const { data } = await client.post('/auth/2fa/enable', { code, wants_device_token: true });
  const { message, device_token: token } = parseResponse(messageResponseSchema, data);
  if (token) onDeviceToken?.(token);
  return message;
}

/** `POST /auth/2fa/disable`. */
export const disableTwoFactor = (client: AxiosInstance, code: string) =>
  postMessage(client, '/auth/2fa/disable', { code });
