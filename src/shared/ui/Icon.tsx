import Svg, { Path } from 'react-native-svg';

import { BRAND_ORANGE, useTheme, type Theme } from '@/core/theme';

import { ICON_SHAPES, type IconName } from './icons';

export type { IconName } from './icons';

export type IconTone =
  | 'default'
  | 'muted'
  | 'primary'
  | 'onPrimary'
  | 'onPrimaryFixed'
  | 'danger'
  | 'warning'
  | 'success';

const COLOR_BY_TONE: Record<IconTone, keyof Theme['colors']> = {
  default: 'text',
  muted: 'textMuted',
  primary: 'primary',
  onPrimary: 'onPrimary',
  onPrimaryFixed: 'onPrimaryFixed',
  danger: 'danger',
  warning: 'warning',
  success: 'success',
};

/** Tons sur lesquels les maquettes gardent l'accent orange ; les autres sont monochromes. */
const ACCENTED: readonly (keyof Theme['colors'])[] = [
  'text',
  'textMuted',
  'primary',
  'onPrimaryFixed',
];

export interface IconProps {
  name: IconName;
  /** Côté du carré de dessin, en points. */
  size?: number;
  tone?: IconTone;
  /** Couleur explicite, prioritaire sur `tone`. */
  color?: string;
  /**
   * Accent orange de l'icône. Par défaut, présent sur les couleurs neutres et l'accent du thème,
   * absent sur les couleurs sémantiques et sur un fond déjà orange.
   */
  accent?: boolean;
  /** Fourni, l'icône devient porteuse de sens pour les lecteurs d'écran. */
  label?: string;
  testID?: string;
}

/** Icône pleine bicolore, tracés repris des maquettes. Décorative par défaut. */
export function Icon({
  name,
  size = 20,
  tone = 'default',
  color,
  accent,
  label,
  testID,
}: IconProps) {
  const theme = useTheme();
  const base = color ?? theme.colors[COLOR_BY_TONE[tone]];
  const accented = accent ?? ACCENTED.some((key) => theme.colors[key] === base);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      testID={testID}
      accessible={label !== undefined}
      accessibilityRole={label !== undefined ? 'image' : undefined}
      accessibilityLabel={label}
      importantForAccessibility={label === undefined ? 'no' : 'yes'}
    >
      {ICON_SHAPES[name].map((d, index) => (
        <Path
          key={index}
          d={d}
          fillRule="evenodd"
          fill={index > 0 && accented ? BRAND_ORANGE : base}
        />
      ))}
    </Svg>
  );
}
