import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { MIN_TOUCH_TARGET } from '@/core/responsive';
import { useTheme } from '@/core/theme';

import { Icon } from './Icon';

const SIZE = 44;

export interface BackButtonProps {
  onPress: () => void;
  label?: string;
  /** Croix des écrans modaux, à la place du chevron. */
  close?: boolean;
}

/** Bouton de retour carré, arrondi et cerclé des maquettes ; zone tactile portée à 48 points. */
export function BackButton({ onPress, label, close = false }: BackButtonProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? t('common:actions.back')}
      onPress={onPress}
      hitSlop={(MIN_TOUCH_TARGET - SIZE) / 2}
      style={({ pressed }) => ({
        width: SIZE,
        height: SIZE,
        borderRadius: theme.radius.tile,
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      <Icon name={close ? 'close' : 'chevronL'} size={close ? 18 : 20} />
    </Pressable>
  );
}
