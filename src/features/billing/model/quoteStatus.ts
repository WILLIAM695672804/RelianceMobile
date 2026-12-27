import type { PillTone as BadgeTone } from '@/shared/ui';

/** Statuts d'un devis (`quotes.status`). */
export const QUOTE_STATUSES = [
  'draft',
  'sent',
  'countered',
  'accepted',
  'rejected',
  'expired',
  'superseded',
] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

/** Statuts d'une facture (`invoices.status`). */
export const INVOICE_STATUSES = ['unpaid', 'paid', 'cancelled'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

const QUOTE_TONES: Record<QuoteStatus, BadgeTone> = {
  draft: 'neutral',
  sent: 'warning',
  countered: 'warning',
  accepted: 'success',
  rejected: 'danger',
  expired: 'neutral',
  superseded: 'neutral',
};

const INVOICE_TONES: Record<InvoiceStatus, BadgeTone> = {
  unpaid: 'warning',
  paid: 'success',
  cancelled: 'neutral',
};

export function quoteToneOf(status: string): BadgeTone {
  return (QUOTE_TONES as Record<string, BadgeTone>)[status] ?? 'neutral';
}

export function invoiceToneOf(status: string): BadgeTone {
  return (INVOICE_TONES as Record<string, BadgeTone>)[status] ?? 'neutral';
}

/** Seul un brouillon s'envoie au client. */
export function isQuoteSendable(status: string): boolean {
  return status === 'draft';
}

/** Seul un devis envoyé s'accepte, se refuse ou se négocie. */
export function isQuoteDecidable(status: string): boolean {
  return status === 'sent';
}

export function sumLines<T extends { amount: number }>(lines: T[]): number {
  return lines.reduce((total, line) => total + line.amount, 0);
}
