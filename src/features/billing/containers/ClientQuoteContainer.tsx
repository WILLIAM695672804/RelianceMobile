import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { describeError, normalizeError } from '@/core/errors';
import { useSession } from '@/core/session';
import { useRequest } from '@/features/requests';
import { formatAmount, formatDate } from '@/shared/format';
import type { LineItem } from '@/shared/model';
import {
  BackButton,
  Button,
  ConfirmSheet,
  EmptyState,
  QueryGate,
  Screen,
  useToast,
} from '@/shared/ui';

import {
  useAcceptQuote,
  useNegotiateQuote,
  useRejectQuote,
  useRequestQuotes,
} from '../hooks/useBilling';
import { isQuoteDecidable } from '../model/quoteStatus';
import type { Quote } from '../schemas/billingSchemas';
import { NegotiationCard } from '../ui/NegotiationCard';
import { QuoteView, type QuoteDocument } from '../ui/QuoteView';

/**
 * Lignes du devis : la ventilation du serveur, complétée d'une ligne d'écart si elle ne couvre
 * pas le total (ou d'une ligne forfaitaire si elle est absente). Le total affiché est donc
 * toujours celui que le client engage.
 */
export function quoteLines(quote: Quote, labels: { flat: string; other: string }): LineItem[] {
  const lines: LineItem[] = quote.breakdown.map((line) => ({
    label: line.label,
    quantity: 1,
    unitPrice: line.amount,
  }));
  const covered = lines.reduce((sum, line) => sum + line.unitPrice, 0);
  const gap = quote.total_amount - covered;
  if (gap > 0) {
    lines.push({
      label: lines.length === 0 ? labels.flat : labels.other,
      quantity: 1,
      unitPrice: gap,
    });
  }
  return lines;
}

/** Devis à trancher : le plus récent des devis envoyés. */
export function pendingQuote(quotes: readonly Quote[]): Quote | null {
  return (
    [...quotes]
      .filter((quote) => isQuoteDecidable(quote.status))
      .sort((left, right) => (right.created_at ?? '').localeCompare(left.created_at ?? ''))[0] ??
    null
  );
}

export interface ClientQuoteContainerProps {
  requestId: string;
  onBack: () => void;
  /** Devis accepté : la facture est émise et le séquestre bloqué. */
  onAccepted: () => void;
  /** Recharge du portefeuille, lorsque le solde ne couvre pas le devis. */
  onTopUp: () => void;
  /** Désaccord : annulation de la mission. */
  onCancelMission: () => void;
}

const PAYMENT_REQUIRED = 402;

/** Devis formel du client : acceptation (séquestre bloqué) ou refus. */
export function ClientQuoteContainer({
  requestId,
  onBack,
  onAccepted,
  onTopUp,
  onCancelMission,
}: ClientQuoteContainerProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const clientName = useSession((state) => state.user?.name ?? '');
  const quotes = useRequestQuotes(requestId);
  const request = useRequest(requestId);
  const accept = useAcceptQuote();
  const reject = useRejectQuote();
  const negotiate = useNegotiateQuote();
  const [shortage, setShortage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<'accept' | 'reject' | null>(null);

  const decide = async (quote: Quote, decision: 'accept' | 'reject') => {
    setSubmitting(decision);
    try {
      if (decision === 'accept') {
        await accept.mutateAsync(quote.id);
        toast.show({ kind: 'success', title: t('billing:quotes.acceptedFallback') });
        onAccepted();
      } else {
        await reject.mutateAsync(quote.id);
        // L'écran reste ouvert : il propose d'attendre un autre devis ou d'annuler.
        toast.show({ kind: 'info', title: t('billing:quotes.rejected') });
      }
    } catch (error) {
      const appError = normalizeError(error);
      const message = describeError(appError, t);
      if (appError.status === PAYMENT_REQUIRED) setShortage(message);
      else toast.show({ kind: 'error', title: message });
    } finally {
      setSubmitting(null);
    }
  };

  const counter = async (quote: Quote, amount: number, message: string | null) => {
    try {
      await negotiate.mutateAsync({ quoteId: quote.id, amount, message });
      toast.show({ kind: 'success', title: t('billing:negotiation.sent') });
    } catch (error) {
      toast.show({ kind: 'error', title: describeError(normalizeError(error), t) });
    }
  };

  return (
    <QueryGate queries={[quotes]}>
      {() => {
        const quote = pendingQuote(quotes.data ?? []);
        if (!quote) {
          const countered = quotes.data?.find((item) => item.status === 'countered');
          const accepted = quotes.data?.some((item) => item.status === 'accepted');
          const rejected = !accepted && quotes.data?.some((item) => item.status === 'rejected');
          return (
            <Screen testID="devis-vide">
              <BackButton onPress={onBack} />
              <EmptyState
                icon="file"
                title={t(
                  countered
                    ? 'billing:negotiation.waitingTitle'
                    : rejected
                      ? 'billing:negotiation.rejectedTitle'
                      : 'billing:quoteView.noneTitle',
                )}
                message={
                  countered
                    ? t('billing:negotiation.waiting', {
                        amount: formatAmount(countered.counter_amount ?? 0),
                        total: formatAmount(countered.total_amount),
                      })
                    : t(
                        rejected
                          ? 'billing:negotiation.rejected'
                          : accepted
                            ? 'billing:negotiation.alreadyAccepted'
                            : 'billing:quotes.emptyClient',
                      )
                }
              />
              {countered || rejected ? (
                <View style={{ paddingHorizontal: 20, paddingBottom: 20 }}>
                  <Button
                    label={t('billing:negotiation.cancelMission')}
                    variant="ghost"
                    full
                    onPress={onCancelMission}
                  />
                </View>
              ) : null}
            </Screen>
          );
        }
        const address = request.data?.address;
        const document: QuoteDocument = {
          reference: `#${quote.id.slice(0, 8).toUpperCase()}`,
          validUntil: quote.valid_until ? formatDate(quote.valid_until) : null,
          issuer: {
            name: quote.issuer?.name ?? '',
            photo: quote.issuer?.avatar_url,
            role: t('billing:quoteView.issuerRole'),
          },
          recipient: {
            name: clientName,
            place: [address?.address, address?.city].filter(Boolean).join(', '),
          },
          lines: quoteLines(quote, {
            flat: request.data?.title ?? t('billing:quoteView.flat'),
            other: t('billing:quoteView.other'),
          }),
          feeRate: 0,
          conditions: [t('billing:quoteView.escrowCondition')],
        };
        return (
          <>
            <QuoteView
              quote={document}
              submitting={submitting}
              onBack={onBack}
              onAccept={() => void decide(quote, 'accept')}
              onReject={() => void decide(quote, 'reject')}
              negotiation={
                <>
                  <NegotiationCard
                    key={`${quote.id}-${quote.total_amount}`}
                    total={quote.total_amount}
                    submitting={negotiate.isPending}
                    onSubmit={(amount, message) => void counter(quote, amount, message)}
                  />
                  <Button
                    label={t('billing:negotiation.cancelMission')}
                    variant="ghost"
                    full
                    onPress={onCancelMission}
                  />
                </>
              }
            />
            <ConfirmSheet
              visible={shortage !== null}
              title={t('billing:quoteView.shortageTitle')}
              message={shortage ?? ''}
              confirmLabel={t('billing:quoteView.topUp')}
              onConfirm={() => {
                setShortage(null);
                onTopUp();
              }}
              onCancel={() => setShortage(null)}
            />
          </>
        );
      }}
    </QueryGate>
  );
}
