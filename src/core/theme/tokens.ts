import type { ViewStyle } from 'react-native';

/** Jetons graphiques : socle de neutres de novembre, accent orange des maquettes du 23/12/2026. */
export type ColorScheme = 'light' | 'dark';

/** Surfaces, textes et filets : un fond blanc d'abord, un seul accent orange. */
export const surfaces = {
  light: {
    background: '#ffffff',
    surface: '#ffffff',
    surfaceMuted: '#f6f6f8',
    surfaceContainer: '#f0f0f3',
    surfaceHigh: '#eaeaef',
    text: '#17161f',
    textMuted: '#57556a',
    border: '#ececf1',
    divider: '#ececf1',
    outlineVariant: '#d6d5df',
    outline: '#85839a',
    ink: '#17161f',
    primaryFixed: '#fff1e6',
    onPrimaryFixed: '#9a3412',
    scrim: 'rgba(10, 10, 18, 0.45)',
  },
  dark: {
    background: '#0e0e12',
    surface: '#16161b',
    surfaceMuted: '#1b1b21',
    surfaceContainer: '#212128',
    surfaceHigh: '#292931',
    text: '#ededf2',
    textMuted: '#a8a6b8',
    border: '#26262e',
    divider: '#26262e',
    outlineVariant: '#3a3946',
    outline: '#7a788c',
    ink: '#ededf2',
    primaryFixed: '#3b1d0d',
    onPrimaryFixed: '#ffc9a8',
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
};

/** Orange vif du logo et des accents d'icône ; trop clair pour porter du texte. */
export const BRAND_ORANGE = '#ff6b00';
/** Encre des en-têtes et des cartes sombres, identique dans les deux thèmes. */
export const BRAND_INK = '#2b2a36';

/**
 * Accent et couleurs sémantiques. Les maquettes du 23/12/2026 ne dessinent que le thème clair :
 * l'orange sombre en est déduit, à contraste suffisant sur `surface`.
 */
export const accents = {
  light: {
    primary: '#c2410c',
    onPrimary: '#ffffff',
    success: '#006c49',
    warning: '#7a5a00',
    danger: '#ba1a1a',
  },
  dark: {
    primary: '#ff8a4c',
    onPrimary: '#331302',
    success: '#5ee0a8',
    warning: '#ffb95f',
    danger: '#ff8a80',
  },
};

/** Fonds teintés des pastilles et des tuiles d'icône. */
export const tints = {
  light: {
    primary: 'rgba(194, 65, 12, 0.10)',
    success: 'rgba(0, 108, 73, 0.10)',
    warning: 'rgba(122, 90, 0, 0.10)',
    danger: 'rgba(194, 65, 12, 0.10)',
    neutral: 'rgba(127, 127, 140, 0.12)',
  },
  dark: {
    primary: 'rgba(255, 138, 76, 0.16)',
    success: 'rgba(94, 224, 168, 0.14)',
    warning: 'rgba(255, 185, 95, 0.14)',
    danger: 'rgba(255, 138, 76, 0.16)',
    neutral: 'rgba(127, 127, 140, 0.18)',
  },
};

export interface Shadows {
  card: ViewStyle;
  nav: ViewStyle;
  sheet: ViewStyle;
}

/** Ombres des maquettes, rendues par `boxShadow` (nouvelle architecture). */
export const shadows: Record<ColorScheme, Shadows> = {
  light: {
    card: {},
    nav: {},
    sheet: {},
  },
  dark: {
    card: {},
    nav: {},
    sheet: {},
  },
};

/** Échelle d'arrondis. */
export const radius = {
  xs: 8,
  sm: 10,
  md: 12,
  tile: 14,
  lg: 20,
  card: 20,
  xl: 28,
  sheet: 28,
  pill: 9999,
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

/** Élévations Android, conservées pour l'ancienne interface jusqu'à sa suppression. */
export const elevation = {
  none: { elevation: 0 },
  low: { elevation: 1 },
  medium: { elevation: 3 },
  high: { elevation: 6 },
};

/** Noms des polices chargées par `useAppFonts` (Plus Jakarta Sans, une famille par graisse). */
export const fontFamily = {
  display: 'PlusJakartaSans_700Bold',
  displaySemiBold: 'PlusJakartaSans_600SemiBold',
  body: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
};

export const fontSize = { caption: 12, label: 13, body: 15, subtitle: 17, title: 22, display: 28 };

export interface Theme {
  scheme: ColorScheme;
  colors: typeof surfaces.light & typeof accents.light;
  tint: typeof tints.light;
  shadow: Shadows;
  radius: typeof radius;
  spacing: typeof spacing;
  fontFamily: typeof fontFamily;
  fontSize: typeof fontSize;
  elevation: typeof elevation;
}

export function buildTheme(scheme: ColorScheme): Theme {
  return {
    scheme,
    colors: { ...surfaces[scheme], ...accents[scheme] },
    tint: tints[scheme],
    shadow: shadows[scheme],
    radius,
    spacing,
    fontFamily,
    fontSize,
    elevation,
  };
}
