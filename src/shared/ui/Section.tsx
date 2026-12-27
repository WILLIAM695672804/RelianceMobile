import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useResponsive } from '@/core/responsive';

import { Text } from './Text';

export interface SectionProps {
  /** Surtitre en petites capitales. */
  eyebrow?: string;
  title?: string;
  /** Lien ou bouton aligné à droite du titre. */
  action?: ReactNode;
  children: ReactNode;
  testID?: string;
}

/** Bloc titré des maquettes : titre de 17 points dans la gouttière, contenu libre. */
export function Section({ eyebrow, title, action, children, testID }: SectionProps) {
  const { gutter } = useResponsive();
  return (
    <View testID={testID} style={{ marginBottom: 24 }}>
      {title ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: gutter,
            marginBottom: 12,
            minHeight: 24,
            gap: 8,
          }}
        >
          <View style={{ flexShrink: 1 }}>
            {eyebrow ? (
              <Text variant="eyebrow" tone="muted" style={{ letterSpacing: 0.8 }}>
                {eyebrow}
              </Text>
            ) : null}
            <Text variant="section" accessibilityRole="header">
              {title}
            </Text>
          </View>
          {action}
        </View>
      ) : null}
      {children}
    </View>
  );
}
