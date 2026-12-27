import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Pressable,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native';

import { MAX_FONT_SCALE, MIN_TOUCH_TARGET, useResponsive } from '@/core/responsive';
import { useTheme } from '@/core/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export interface FieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  icon?: IconName;
  /** Saisie masquée, avec un bouton pour l'afficher. */
  secure?: boolean;
  /** Message d'erreur affiché sous le champ. */
  error?: string;
  /** Fond grisé des écrans d'accès. */
  filled?: boolean;
  keyboardType?: KeyboardTypeOptions;
  autoComplete?: TextInputProps['autoComplete'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  /** Saisie sur plusieurs lignes (description) : cadre de 120 points au moins. */
  multiline?: boolean;
  /** Aide affichée sous le champ lorsqu'il n'y a pas d'erreur. */
  hint?: string;
  maxLength?: number;
  testID?: string;
}

/** Champ des maquettes : libellé au-dessus, cadre de 52 points, icône d'appel facultative. */
export function Field({
  label,
  value,
  onChangeText,
  onBlur,
  placeholder,
  icon,
  secure = false,
  error,
  keyboardType,
  autoComplete,
  autoCapitalize,
  multiline = false,
  hint,
  maxLength,
  filled = false,
  testID,
}: FieldProps) {
  const theme = useTheme();
  const { typeScale } = useResponsive();
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);
  const hidden = secure && !revealed;

  return (
    <View style={{ gap: 6 }}>
      <Text variant="caption" tone="muted" style={{ fontFamily: theme.fontFamily.bodySemiBold }}>
        {label}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: multiline ? 'flex-start' : 'center',
          gap: 12,
          height: multiline ? undefined : 52,
          minHeight: multiline ? 120 : undefined,
          paddingVertical: multiline ? 14 : 0,
          paddingLeft: 16,
          paddingRight: secure ? 2 : 16,
          borderRadius: theme.radius.tile,
          borderWidth: 1.5,
          borderColor: error ? theme.colors.danger : theme.colors.border,
          backgroundColor: filled ? theme.colors.surfaceMuted : theme.colors.surface,
        }}
      >
        {icon ? <Icon name={icon} size={20} /> : null}
        <View
          style={{
            flex: 1,
            height: multiline ? undefined : '100%',
            minHeight: multiline ? 92 : undefined,
            justifyContent: multiline ? 'flex-start' : 'center',
          }}
        >
          {/* Texte indicatif dessiné par nos soins : Android rend le texte indicatif natif
              dans la police du système (relevé sur Galaxy S22), et non dans Plus Jakarta Sans. */}
          {placeholder && value.length === 0 ? (
            <Text
              variant="body"
              tone="muted"
              numberOfLines={multiline ? undefined : 1}
              testID={testID ? `${testID}-indicatif` : undefined}
              style={{ position: 'absolute', left: 0, right: 0, top: multiline ? 0 : undefined }}
            >
              {placeholder}
            </Text>
          ) : null}
          <TextInput
            testID={testID}
            accessibilityLabel={label}
            accessibilityHint={error ?? placeholder}
            value={value}
            onChangeText={onChangeText}
            onBlur={onBlur}
            secureTextEntry={hidden}
            keyboardType={keyboardType}
            autoComplete={autoComplete}
            autoCapitalize={autoCapitalize}
            multiline={multiline}
            maxLength={maxLength}
            textAlignVertical={multiline ? 'top' : 'center'}
            maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={{
              flex: 1,
              padding: 0,
              lineHeight: multiline ? 22 * typeScale : undefined,
              fontFamily: theme.fontFamily.body,
              fontSize: 15 * typeScale,
              color: theme.colors.text,
            }}
          />
        </View>
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t(
              revealed ? 'common:field.hidePassword' : 'common:field.showPassword',
            )}
            onPress={() => setRevealed((current) => !current)}
            style={{
              width: MIN_TOUCH_TARGET,
              height: MIN_TOUCH_TARGET,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="eye" size={20} tone={revealed ? 'primary' : 'default'} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text variant="caption" tone="danger" accessibilityRole="text">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" tone="muted" style={{ fontFamily: theme.fontFamily.body }}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}
