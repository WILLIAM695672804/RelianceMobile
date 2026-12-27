import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { MIN_TOUCH_TARGET } from '@/core/responsive';
import { useTheme } from '@/core/theme';
import { Icon, Text } from '@/shared/ui';

export interface CheckRowProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Contenu affiché à la place du libellé (liens). */
  children?: ReactNode;
}

/** Case à cocher et son libellé, toute la ligne étant sensible. */
export function CheckRow({ label, checked, onChange, children }: CheckRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={{
        flexShrink: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        minHeight: MIN_TOUCH_TARGET,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 5,
          borderWidth: 1.5,
          borderColor: checked ? theme.colors.primary : theme.colors.outline,
          backgroundColor: checked ? theme.colors.primary : theme.colors.surface,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <Icon name="check" size={13} tone="onPrimary" /> : null}
      </View>
      {children ?? (
        <Text variant="body" tone="muted" style={{ flexShrink: 1, fontSize: 14, lineHeight: 20 }}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
