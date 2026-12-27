import { formatAmount, formatNumber } from '@/shared/format';

import { Text, type TextProps } from './Text';

export interface AmountProps extends Pick<TextProps, 'variant' | 'tone' | 'style'> {
  value: number;
  /** Corps de la devise, plus petit que celui du nombre. */
  unitSize?: number;
}

/** Montant mis en valeur : le nombre domine, la devise suit en petit. */
export function Amount({ value, unitSize = 13, ...text }: AmountProps) {
  return (
    <Text {...text} accessibilityLabel={formatAmount(value)}>
      {formatNumber(value)}
      <Text variant="labelStrong" tone="muted" style={{ fontSize: unitSize, letterSpacing: 0 }}>
        {'\u00a0FCFA'}
      </Text>
    </Text>
  );
}
