import { View } from 'react-native';

import { useTheme } from '@/core/theme';

/** Interrupteur dessiné comme dans les maquettes ; la ligne qui le porte reçoit l'appui. */
export function Toggle({ value, success = false }: { value: boolean; success?: boolean }) {
  const theme = useTheme();
  const active = success ? theme.colors.success : theme.colors.primary;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{
        width: 44,
        height: 26,
        borderRadius: 13,
        padding: 3,
        alignItems: value ? 'flex-end' : 'flex-start',
        backgroundColor: value ? active : theme.colors.outlineVariant,
      }}
    >
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#ffffff' }} />
    </View>
  );
}
