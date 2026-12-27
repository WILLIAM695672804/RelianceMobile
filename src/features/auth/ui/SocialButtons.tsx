import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { Icon, Text } from '@/shared/ui';

import type { SocialProvider } from '../schemas/socialSchemas';

/** Noms de marque, identiques dans toutes les langues. */
const NAMES: Record<SocialProvider, string> = { google: 'Google', apple: 'Apple' };

export interface SocialButtonsProps {
  providers: readonly SocialProvider[];
  /** Fournisseur dont la page est en cours d'ouverture. */
  pending?: SocialProvider | null;
  /** Fonction suspendue : boutons visibles, grisés et inertes. */
  frozen?: boolean;
  onPress: (provider: SocialProvider) => void;
}

/** « Ou continuer avec » : connexion ou inscription par Google et Apple. */
export function SocialButtons({
  providers,
  pending = null,
  frozen = false,
  onPress,
}: SocialButtonsProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  if (providers.length === 0) return null;
  const rule = <View style={{ flex: 1, height: 1, backgroundColor: theme.colors.divider }} />;
  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {rule}
        <Text variant="body" tone="muted" style={{ fontSize: 14 }}>
          {t('auth:social.or')}
        </Text>
        {rule}
      </View>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {providers.map((provider) => (
          <Pressable
            key={provider}
            accessibilityRole="button"
            accessibilityLabel={t('auth:social.continueWith', { provider: NAMES[provider] })}
            accessibilityState={{
              disabled: frozen || pending !== null,
              busy: pending === provider,
            }}
            disabled={frozen || pending !== null}
            onPress={() => onPress(provider)}
            style={({ pressed }) => ({
              flex: 1,
              height: 52,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              borderRadius: 26,
              borderWidth: 1,
              borderColor: theme.colors.outlineVariant,
              backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
              opacity: frozen || (pending !== null && pending !== provider) ? 0.5 : 1,
            })}
          >
            {pending === provider ? (
              <ActivityIndicator color={theme.colors.primary} />
            ) : (
              <>
                <Icon name={provider} size={20} />
                <Text variant="bodyStrong">{NAMES[provider]}</Text>
              </>
            )}
          </Pressable>
        ))}
      </View>
      <Text variant="caption" tone="muted" align="center">
        {t(frozen ? 'auth:social.frozen' : 'auth:social.terms')}
      </Text>
    </View>
  );
}
