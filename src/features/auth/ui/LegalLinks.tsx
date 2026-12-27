import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { MIN_TOUCH_TARGET } from '@/core/responsive';
import { Text } from '@/shared/ui';

export interface LegalLinksProps {
  onLegal: (kind: 'terms' | 'privacy') => void;
}

/** Liens vers les conditions d'utilisation et la politique de confidentialité. */
export function LegalLinks({ onLegal }: LegalLinksProps) {
  const { t } = useTranslation();
  const link = (kind: 'terms' | 'privacy') => (
    <Pressable
      accessibilityRole="link"
      onPress={() => onLegal(kind)}
      style={{ minHeight: MIN_TOUCH_TARGET, justifyContent: 'center', paddingHorizontal: 4 }}
    >
      <Text variant="caption" tone="muted">
        {t(`legal:links.${kind}`)}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
      {link('terms')}
      <Text variant="caption" tone="muted">
        {t('legal:links.separator')}
      </Text>
      {link('privacy')}
    </View>
  );
}
