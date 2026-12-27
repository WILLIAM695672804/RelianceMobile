import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { applyServerErrors, describeError, normalizeError } from '@/core/errors';
import { FormField } from '@/shared/forms';
import { formatAmount } from '@/shared/format';
import { Banner, Button, Card, Text } from '@/shared/ui';

import { useSelectTechnician } from '../hooks/useMatching';
import { offerFormSchema, toOfferPayload } from '../schemas/matchingSchemas';

export interface OfferFormProps {
  requestId: string;
  technicianId: string;
  /** Prix indicatif de l'analyse de la demande. */
  suggestedPrice: number | null;
  /** Tarif affiché par le technicien pour la compétence demandée : il préremplit l'offre. */
  technicianRate: number | null;
  /** Transport du technicien, bloqué dès son accord. */
  travelFee?: number | null;
  onTopUp?: () => void;
  onSent: () => void;
}

/** Offre adressée au technicien choisi : prix (prérempli) et message facultatif. */
export function OfferForm({
  requestId,
  technicianId,
  suggestedPrice,
  technicianRate,
  travelFee,
  onTopUp,
  onSent,
}: OfferFormProps) {
  const { t } = useTranslation();
  const selectTechnician = useSelectTechnician(requestId);
  const initialPrice = technicianRate ?? suggestedPrice;
  const [short, setShort] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm({
    resolver: zodResolver(offerFormSchema),
    defaultValues: {
      price: initialPrice != null ? String(Math.round(initialPrice)) : '',
      message: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setShort(false);
    try {
      await selectTechnician.mutateAsync(toOfferPayload(technicianId, values));
      onSent();
    } catch (error) {
      const appError = normalizeError(error);
      setShort(appError.status === 402);
      // L'identifiant du technicien n'est pas un champ du formulaire : son erreur est affichée en tête.
      const technicianError = appError.fieldErrors.technician_id?.[0];
      if (technicianError) setFormError(technicianError);
      else if (!applyServerErrors(form.setError, appError)) {
        setFormError(describeError(appError, t));
      }
    }
  });

  return (
    <Card padding={16}>
      <View style={{ gap: 14 }}>
        <Text variant="section">{t('matching:offer.yourOffer')}</Text>
        {suggestedPrice != null ? (
          <Text variant="label" tone="muted">
            {t('matching:offer.suggestedPrice', { amount: formatAmount(suggestedPrice) })}
          </Text>
        ) : null}
        <Text variant="caption" tone="muted">
          {t('matching:offer.priceHint')}
        </Text>
        {travelFee ? (
          <Text variant="labelStrong">
            {t('matching:travel.client', { amount: formatAmount(travelFee) })}
          </Text>
        ) : null}
        {formError ? <Banner tone="danger" message={formError} /> : null}
        {short && onTopUp ? (
          <Button label={t('matching:travel.topUp')} icon="wallet" full onPress={onTopUp} />
        ) : null}
        <FormField
          control={form.control}
          name="price"
          label={t('matching:offer.price')}
          icon="wallet"
          keyboardType="number-pad"
        />
        <FormField
          control={form.control}
          name="message"
          label={t('matching:offer.message')}
          multiline
        />
        <Button
          label={t('matching:offer.submit')}
          iconRight="arrowR"
          size="lg"
          full
          onPress={() => void onSubmit()}
          loading={selectTechnician.isPending}
        />
      </View>
    </Card>
  );
}
