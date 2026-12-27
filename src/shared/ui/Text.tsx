import type { ReactNode } from 'react';
import { StyleSheet, Text as NativeText, type StyleProp, type TextStyle } from 'react-native';

import { MAX_FONT_SCALE, useResponsive } from '@/core/responsive';
import { useTheme, type Theme } from '@/core/theme';

export type TextVariant =
  | 'display'
  | 'headline'
  | 'title'
  | 'section'
  | 'bodyStrong'
  | 'body'
  | 'labelStrong'
  | 'label'
  | 'caption'
  | 'eyebrow';

export type TextTone =
  | 'default'
  | 'muted'
  | 'primary'
  | 'onPrimary'
  | 'onPrimaryFixed'
  | 'danger'
  | 'warning'
  | 'success';

interface VariantSpec {
  size: number;
  lineHeight: number;
  font: keyof Theme['fontFamily'];
  letterSpacing?: number;
  uppercase?: boolean;
}

/** Échelle typographique relevée dans les maquettes Clean Lavender. */
export const TEXT_VARIANTS: Record<TextVariant, VariantSpec> = {
  display: { size: 32, lineHeight: 35, font: 'display', letterSpacing: -1 },
  headline: { size: 30, lineHeight: 32, font: 'display', letterSpacing: -1 },
  title: { size: 22, lineHeight: 28, font: 'display', letterSpacing: -0.4 },
  section: { size: 17, lineHeight: 24, font: 'bodySemiBold' },
  bodyStrong: { size: 15, lineHeight: 22, font: 'bodySemiBold' },
  body: { size: 15, lineHeight: 22, font: 'body' },
  labelStrong: { size: 13, lineHeight: 18, font: 'bodySemiBold' },
  label: { size: 13, lineHeight: 18, font: 'bodyMedium' },
  caption: { size: 12, lineHeight: 16, font: 'bodyMedium' },
  eyebrow: { size: 11, lineHeight: 14, font: 'bodySemiBold', letterSpacing: 1.5, uppercase: true },
};

const COLOR_BY_TONE: Record<TextTone, keyof Theme['colors']> = {
  default: 'text',
  muted: 'textMuted',
  primary: 'primary',
  onPrimary: 'onPrimary',
  onPrimaryFixed: 'onPrimaryFixed',
  danger: 'danger',
  warning: 'warning',
  success: 'success',
};

export interface TextProps {
  children: ReactNode;
  variant?: TextVariant;
  tone?: TextTone;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  /** Réduit la taille pour tenir sur `numberOfLines` lignes (étiquettes d'onglet). */
  adjustsFontSizeToFit?: boolean;
  /** Réduction maximale admise avec `adjustsFontSizeToFit`. */
  minimumFontScale?: number;
  accessibilityRole?: 'header' | 'text';
  /** Énoncé destiné aux lecteurs d'écran, à la place du texte affiché. */
  accessibilityLabel?: string;
  /** Texte sélectionnable (secret à recopier, référence). */
  selectable?: boolean;
  /** Réservé aux marges et aux couleurs calculées ; la typographie vient de la variante. */
  style?: StyleProp<TextStyle>;
  testID?: string;
}

/** Interligne minimal, rapporté au corps. */
const MIN_LINE_RATIO = 1.22;

/** Au demi-point : un arrondi à l'entier fausserait les petits corps. */
const round = (value: number) => Math.round(value * 2) / 2;

/** Texte du système : variante typographique, tonalité, mise à l'échelle adaptative plafonnée. */
export function Text({
  children,
  variant = 'body',
  tone = 'default',
  align,
  numberOfLines,
  adjustsFontSizeToFit,
  minimumFontScale,
  accessibilityRole,
  accessibilityLabel,
  selectable,
  style,
  testID,
}: TextProps) {
  const theme = useTheme();
  const { typeScale } = useResponsive();
  const spec = TEXT_VARIANTS[variant];
  // Une taille imposée par l'écran suit la même échelle que les variantes.
  const custom = StyleSheet.flatten(style) as TextStyle | undefined;
  const size = custom?.fontSize ?? spec.size;
  // Android rogne les jambages (g, j, p) d'un interligne trop serré.
  const lineHeight = Math.max(custom?.lineHeight ?? spec.lineHeight, size * MIN_LINE_RATIO);
  const scaled = { fontSize: round(size * typeScale), lineHeight: round(lineHeight * typeScale) };
  return (
    <NativeText
      testID={testID}
      numberOfLines={numberOfLines}
      adjustsFontSizeToFit={adjustsFontSizeToFit}
      minimumFontScale={minimumFontScale}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      selectable={selectable}
      maxFontSizeMultiplier={MAX_FONT_SCALE}
      style={[
        {
          fontFamily: theme.fontFamily[spec.font],
          letterSpacing: spec.letterSpacing,
          textTransform: spec.uppercase ? 'uppercase' : undefined,
          color: theme.colors[COLOR_BY_TONE[tone]],
          textAlign: align,
        },
        style,
        scaled,
      ]}
    >
      {children}
    </NativeText>
  );
}
