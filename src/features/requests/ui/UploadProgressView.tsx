import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/core/theme';
import { BrandLoader, Button, Text } from '@/shared/ui';

export interface UploadProgressViewProps {
  /** Part transmise, de 0 à 1. */
  progress: number;
  onCancel: () => void;
}

/**
 * Envoi des photos (maquette « Chargement long »). Une fois tout transmis, la demande est
 * créée côté serveur : l'annulation n'est plus proposée, elle serait sans effet.
 */
export function UploadProgressView({ progress, onCancel }: UploadProgressViewProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const percent = Math.min(100, Math.floor(progress * 100));
  const sent = percent >= 100;
  const label = t(sent ? 'requests:upload.processing' : 'requests:upload.sending');
  return (
    <View
      testID="envoi-demande"
      accessibilityViewIsModal
      style={[
        StyleSheet.absoluteFill,
        {
          backgroundColor: theme.colors.background,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
        },
      ]}
    >
      <BrandLoader size={144} label={label} />
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: 100, now: percent }}
        style={{ alignItems: 'center', marginTop: 24 }}
      >
        <Text variant="headline" style={{ fontSize: 28, lineHeight: 34 }}>
          {`${percent} %`}
        </Text>
        <Text variant="body" tone="muted" style={{ marginTop: 6 }}>
          {label}
        </Text>
      </View>
      {sent ? null : (
        <View style={{ marginTop: 32 }}>
          <Button label={t('requests:upload.cancel')} variant="ghost" onPress={onCancel} />
        </View>
      )}
    </View>
  );
}
