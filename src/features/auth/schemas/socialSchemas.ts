import { z } from 'zod';

import { apiUserSchema } from '@/core/session';

export const SOCIAL_PROVIDERS = ['google', 'apple'] as const;
export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number];

const isKnown = (name: string): name is SocialProvider =>
  (SOCIAL_PROVIDERS as readonly string[]).includes(name);

/** `GET /auth/social/providers` ; un fournisseur inconnu de cette version est ignoré. */
export const socialProvidersSchema = z.object({
  providers: z.array(z.string()).transform((names) => names.filter(isKnown)),
});

/** `POST /auth/social/{provider}/start`. */
export const socialStartSchema = z.object({ url: z.url(), secret: z.string() });

/** `POST /auth/social/exchange`. */
export const socialExchangeSchema = z.object({ user: apiUserSchema, created: z.boolean() });
