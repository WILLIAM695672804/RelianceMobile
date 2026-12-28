import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { canLockPayments, isPaymentLockEnabled, setPaymentLock } from '@/core/security';
import { SwitchRow, Text } from '@/shared/ui';

/** Réglage facultatif : empreinte ou visage avant chaque paiement de mission. */
export function PaymentLockRow() {
  const { t } = useTranslation();
  const [enabled, setEnabled] = useState(isPaymentLockEnabled);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!canLockPayments()) return null;

  const change = async (next: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const check = await setPaymentLock(
        next,
        t('profile:settings.paymentLockPrompt'),
        t('common:actions.cancel'),
      );
      setEnabled(isPaymentLockEnabled());
      if (check === 'unavailable' && next) setError(t('profile:settings.paymentLockUnavailable'));
    } catch {
      setError(t('errors:unknown'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
      <SwitchRow
        icon="lock"
        label={t('profile:settings.paymentLock')}
        hint={t('profile:settings.paymentLockHint')}
        value={enabled}
        disabled={busy}
        onChange={(next) => void change(next)}
      />
      {error ? (
        <Text variant="caption" tone="danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
