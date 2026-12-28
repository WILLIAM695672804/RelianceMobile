import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useTheme } from '@/core/theme';

import { describeError, normalizeError } from '@/core/errors';
import {
  Banner,
  Button,
  Card,
  ListRow,
  Pill,
  QueryGate,
  Screen,
  Text,
  TopBar,
  type PillTone,
} from '@/shared/ui';
import { formatAmount, formatDate } from '@/shared/format';

import { useConfirmPayment, usePayment } from '../hooks/usePayments';
import { walletKeys } from '../hooks/walletKeys';
import { isPaymentPending, type PaymentStatus } from '../schemas/paymentSchemas';

const TONE_BY_STATUS: Record<PaymentStatus, PillTone> = {
  pending: 'warning',
  settled: 'success',
  failed: 'danger',
  refunded: 'neutral',
};

export interface PaymentConfirmationScreenProps {
  paymentId: string;
  onBack?: () => void;
  /** Retour au portefeuille, une fois le paiement réglé. */
  onDone: () => void;
}

/**
 * Attente d'un paiement : le client valide la demande reçue de son opérateur, sans quitter
 * l'application. L'état est relu en continu ; seul le serveur déclare un paiement réglé.
 */
export function PaymentConfirmationScreen({
  paymentId,
  onBack,
  onDone,
}: PaymentConfirmationScreenProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const payment = usePayment(paymentId);
  const confirm = useConfirmPayment(paymentId);
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: 'danger' | 'warning'; text: string } | null>(null);
  const status = confirm.data ? 'settled' : payment.data?.status;
  const withdrawal = payment.data ? !payment.data.payer_id : false;
  const pending = status ? isPaymentPending(status) : false;

  // Réglé pendant l'attente : le solde affiché ailleurs est périmé.
  useEffect(() => {
    if (status === 'settled') void queryClient.invalidateQueries({ queryKey: walletKeys.wallet() });
  }, [status, queryClient]);

  const validate = async () => {
    setNotice(null);
    try {
      const settled = await confirm.mutateAsync();
      if (!settled) setNotice({ tone: 'warning', text: t('wallet:payment.stillPending') });
    } catch (cause) {
      const error = normalizeError(cause);
      // Un échec est déjà annoncé par l'état du paiement ; un paiement traité entre-temps, aussi.
      if (error.status !== 422 && error.status !== 409)
        setNotice({ tone: 'danger', text: describeError(error, t) });
    }
  };

  return (
    <Screen
      testID="confirmation-paiement"
      onRefresh={() => void payment.refetch()}
      refreshing={payment.isRefetching}
      footer={
        <View style={{ gap: 10 }}>
          {notice && pending ? <Banner tone={notice.tone} message={notice.text} /> : null}
          {status === 'settled' && !withdrawal ? (
            <Banner tone="success" message={t('wallet:payment.settled')} />
          ) : null}
          {status === 'failed' ? (
            <Banner tone="danger" message={t('wallet:payment.failed')} />
          ) : null}
          {pending && !withdrawal ? (
            <Button
              label={t('wallet:payment.confirm')}
              icon="check"
              size="lg"
              full
              onPress={() => void validate()}
              loading={confirm.isPending}
            />
          ) : (
            <Button label={t('wallet:payment.done')} size="lg" full onPress={onDone} />
          )}
        </View>
      }
    >
      <TopBar title={t('wallet:payment.title')} onBack={onBack ?? onDone} />
      <QueryGate queries={[payment]}>
        {() => {
          const data = payment.data!;
          const shown = status ?? data.status;
          return (
            <View style={{ paddingHorizontal: 20, gap: 14 }}>
              <Card padding={20}>
                <View style={{ alignItems: 'center', gap: 10 }}>
                  <Pill
                    label={t(`wallet:payment.statuses.${shown}`)}
                    tone={TONE_BY_STATUS[shown]}
                  />
                  <Text
                    variant="display"
                    style={{ fontFamily: theme.fontFamily.display }}
                    align="center"
                  >
                    {formatAmount(data.amount)}
                  </Text>
                </View>
              </Card>
              <Card padding={0}>
                {data.method ? (
                  <ListRow
                    icon="wallet"
                    title={t('wallet:payment.method', {
                      method: t(`wallet:methods.${data.method}`, { defaultValue: data.method }),
                    })}
                  />
                ) : null}
                {data.external_ref ? (
                  <ListRow
                    icon="file"
                    divider={Boolean(data.method)}
                    title={t('wallet:payment.reference', { reference: data.external_ref })}
                  />
                ) : null}
                {data.created_at ? (
                  <ListRow
                    icon="calendar"
                    divider
                    title={t('wallet:payment.createdAt', { date: formatDate(data.created_at) })}
                  />
                ) : null}
              </Card>
              <Text variant="label" tone="muted">
                {t(
                  withdrawal && pending
                    ? 'wallet:payment.withdrawalHint'
                    : pending
                      ? 'wallet:payment.hint'
                      : 'wallet:payment.doneHint',
                )}
              </Text>
            </View>
          );
        }}
      </QueryGate>
    </Screen>
  );
}
