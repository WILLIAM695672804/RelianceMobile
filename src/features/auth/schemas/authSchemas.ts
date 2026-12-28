import { z } from 'zod';

import { apiUserSchema } from '@/core/session';

// --- Réponses -------------------------------------------------------------

/** `POST /auth/login` (200). */
export const loginResponseSchema = z.object({
  message: z.string(),
  user: apiUserSchema,
  /** Jeton d'appareil reconnu, remis après un code 2FA valide. */
  device_token: z.string().optional(),
});

/** Réponses réduites à un message (déconnexion, mot de passe, 2FA, vérification). */
export const messageResponseSchema = z.object({
  message: z.string(),
  device_token: z.string().optional(),
});

/** `POST /auth/2fa/generate`. */
export const twoFactorSetupSchema = z.object({ secret: z.string(), qr_code_svg: z.string() });

// --- Formulaires (messages = clés de traduction du namespace `auth`) ------

const requiredText = z.string().trim().min(1, { error: 'auth:validation.required' });
const emailField = requiredText.pipe(z.email({ error: 'auth:validation.email' }));

export const loginFormSchema = z.object({
  email: emailField,
  password: z.string().min(1, { error: 'auth:validation.required' }),
  remember: z.boolean(),
});
export type LoginFormValues = z.infer<typeof loginFormSchema>;

export const forgotPasswordFormSchema = z.object({ email: emailField });
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;

export const twoFactorCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, { error: 'auth:validation.twoFactorCode' }),
});
export type TwoFactorCodeValues = z.infer<typeof twoFactorCodeSchema>;
