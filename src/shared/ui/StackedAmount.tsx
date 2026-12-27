import { View } from 'react-native';

import { formatAmount, formatNumber } from '@/shared/format';

import { Text } from './Text';

export interface StackedAmountProps {
  value: number;
  /** Mention sous le montant ; « FCFA » par défaut. */
  unit?: string;
}

/** Montant des listes : la devise, réduite, passe sous le nombre. */
export function StackedAmount({ value, unit = 'FCFA' }: StackedAmountProps) {
  return (
    <View
      accessible
      accessibilityLabel={formatAmount(value)}
      style={{ alignItems: 'flex-end', flexShrink: 0 }}
    >
      <Text variant="bodyStrong" style={{ lineHeight: 19 }}>
        {formatNumber(value)}
      </Text>
      <Text variant="caption" tone="muted" style={{ fontSize: 10, lineHeight: 13 }}>
        {unit}
      </Text>
    </View>
  );
}
