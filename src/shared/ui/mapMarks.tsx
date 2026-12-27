import { View } from 'react-native';

import { useTheme } from '@/core/theme';

import { Avatar } from './Avatar';
import type { GeoPin } from './geoMapModel';
import { Text } from './Text';

/** Repère d'une personne ; `count` > 1 : regroupement de repères voisins. */
export function PinMark({
  lead,
  count,
  compact,
}: {
  lead: GeoPin;
  count: number;
  compact: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={count > 1 ? `${lead.label} +${count - 1}` : lead.label}
      style={{ paddingTop: count > 1 ? 10 : 0, paddingRight: count > 1 ? 12 : 0 }}
    >
      <View
        style={{
          padding: 2,
          borderRadius: 22,
          backgroundColor: theme.colors.surface,
          boxShadow: '0px 4px 10px rgba(0,0,0,0.25)',
        }}
      >
        <Avatar name={lead.label} uri={lead.photo} color={lead.color} size={compact ? 28 : 36} />
      </View>
      {count > 1 ? (
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            minWidth: 22,
            height: 22,
            paddingHorizontal: 5,
            borderRadius: 11,
            borderWidth: 2,
            borderColor: theme.colors.surface,
            backgroundColor: theme.colors.text,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text variant="caption" style={{ color: theme.colors.background, fontSize: 11 }}>
            {`+${count - 1}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Position de l'utilisateur ou lieu de l'intervention. */
export function YouMark() {
  const theme = useTheme();
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: `${theme.colors.primary}55`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 12,
          height: 12,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: '#ffffff',
          backgroundColor: theme.colors.primary,
        }}
      />
    </View>
  );
}
