import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MIN_TOUCH_TARGET } from '@/core/responsive';
import { BRAND_INK, useTheme } from '@/core/theme';
import { BackButton, HeaderPattern, LogoMark, Text } from '@/shared/ui';

export interface AuthHeaderProps {
  title: string;
  subtitle?: string;
  /** Logo réduit, remonté entre les deux actions. */
  compact?: boolean;
  onBack?: () => void;
  /** Passage à l'autre écran d'accès (« Créer un compte », « Se connecter »). */
  action?: { label: string; onPress: () => void };
}

/** En-tête sombre des écrans d'accès : motif d'outils, logo, titre centré, bas arrondi. */
export function AuthHeader({ title, subtitle, compact = false, onBack, action }: AuthHeaderProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        backgroundColor: BRAND_INK,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        overflow: 'hidden',
        paddingTop: insets.top + 8,
        paddingBottom: compact ? 24 : 40,
      }}
    >
      <HeaderPattern />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          minHeight: MIN_TOUCH_TARGET,
          paddingHorizontal: 20,
        }}
      >
        {onBack ? <BackButton onPress={onBack} /> : <View />}
        {action ? <HeaderLink onPress={action.onPress}>{action.label}</HeaderLink> : null}
      </View>
      <View
        style={{ alignItems: 'center', paddingHorizontal: 24, marginTop: compact ? -28 : 4 }}
        pointerEvents="none"
      >
        <LogoMark size={compact ? 56 : 72} color="#ffffff" />
        <Text
          variant="display"
          align="center"
          accessibilityRole="header"
          style={{
            color: '#ffffff',
            fontSize: 28,
            lineHeight: 34,
            letterSpacing: -0.28,
            marginTop: 14,
          }}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text
            variant="body"
            align="center"
            style={{
              color: theme.scheme === 'dark' ? theme.colors.textMuted : theme.colors.outlineVariant,
              fontSize: 14,
              lineHeight: 20,
              marginTop: 4,
            }}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function HeaderLink({ children, onPress }: { children: ReactNode; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={{ minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', paddingHorizontal: 4 }}
    >
      <Text variant="bodyStrong" style={{ color: '#ffffff' }}>
        {children}
      </Text>
    </Pressable>
  );
}
