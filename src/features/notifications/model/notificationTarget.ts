import type { AppNotification } from '../schemas/notificationSchemas';
import { categoryOf } from './notificationGroups';

/** Destination ouverte au toucher d'une notification, indépendante du routeur. */
export type NotificationTarget =
  | { kind: 'conversation'; id: string }
  | { kind: 'request'; id: string }
  | { kind: 'mission' }
  | { kind: 'quotes'; id: string }
  | { kind: 'proposal'; id: string }
  | { kind: 'kyc' }
  | { kind: 'agency' }
  | { kind: 'wallet' };

/** Réponse attendue sur un devis : l'écran des devis s'ouvre directement. */
const QUOTE_TYPES = new Set(['quote_received', 'quote_rejected', 'quote_countered']);

function idOf(notification: Pick<AppNotification, 'payload'>, key: string): string | null {
  const value = notification.payload?.[key];
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/**
 * Destination d'une notification, déduite des identifiants de sa charge utile : conversation
 * d'abord, puis demande (côté client) ou mission (côté technicien), enfin portefeuille.
 */
export function notificationTarget(
  notification: Pick<AppNotification, 'payload'>,
  role: 'client' | 'technicien' | 'agence' | null,
): NotificationTarget | null {
  const conversationId = idOf(notification, 'conversation_id');
  if (conversationId) return { kind: 'conversation', id: conversationId };

  const category = categoryOf(notification);
  if (category === 'finance') return { kind: 'wallet' };

  const proposalId = idOf(notification, 'proposal_id');
  if (role === 'technicien' && proposalId) return { kind: 'proposal', id: proposalId };

  const requestId = idOf(notification, 'request_id');
  const type = notification.payload?.type;
  if (role === 'technicien' && type === 'kyc_status') return { kind: 'kyc' };
  if (typeof type === 'string' && type.startsWith('agency_')) return { kind: 'agency' };
  if (requestId && typeof type === 'string' && QUOTE_TYPES.has(type)) {
    return { kind: 'quotes', id: requestId };
  }
  if (role === 'client' && requestId) return { kind: 'request', id: requestId };
  if (role === 'technicien' && (requestId || idOf(notification, 'job_id'))) {
    return { kind: 'mission' };
  }
  return null;
}
