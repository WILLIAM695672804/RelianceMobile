import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatAmount } from '@/shared/format';
import { FormField } from '@/shared/forms';
import { Button, Card, Text } from '@/shared/ui';

import { negotiationFormSchema } from '../schemas/billingSchemas';

export interface NegotiationCardProps {
  /** Montant du devis : la contre-proposition doit lui être inférieure. */
  total: number;
  submitting?: boolean;
  onSubmit: (amount: number, message: string | null) => void;
}

/** Contre-proposition du client : un montant inférieur au devis et un message facultatif. */
export function NegotiationCard({ total, submitting = false, onSubmit }: NegotiationCardProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const form = useForm({
    resolver: zodResolver(negotiationFormSchema),
    defaultValues: { amount: '', message: '' },
  });

  const submit = form.handleSubmit((values) => {
    const amount = Number(values.amount);
    if (amount >= total) {
      form.setError('amount', { message: 'billing:negotiation.tooHigh' });
      return;
    }
    onSubmit(amount, values.message.trim() || null);
  });

  if (!open) {
    return (
      <Button
        label={t('billing:negotiation.open')}
        icon="chat"
        variant="soft"
        full
        onPress={() => setOpen(true)}
      />
    );
  }
  return (
    <Card padding={16}>
      <View style={{ gap: 12 }}>
        <Text variant="section">{t('billing:negotiation.title')}</Text>
        <Text variant="caption" tone="muted">
          {t('billing:negotiation.hint', { amount: formatAmount(total) })}
        </Text>
        <FormField
          control={form.control}
          name="amount"
          label={t('billing:negotiation.amount')}
          icon="wallet"
          keyboardType="number-pad"
        />
        <FormField
          control={form.control}
          name="message"
          label={t('billing:negotiation.message')}
          multiline
        />
        <Button
          label={t('billing:negotiation.submit')}
          icon="send"
          full
          loading={submitting}
          onPress={() => void submit()}
        />
        <Button
          label={t('common:actions.cancel')}
          variant="ghost"
          full
          onPress={() => setOpen(false)}
        />
      </View>
    </Card>
  );
}
