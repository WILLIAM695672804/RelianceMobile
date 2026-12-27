import { Appearance } from 'react-native';

import type { ColorScheme } from '@/core/theme';
import { createMmkvStore } from '@/core/storage';

const KEY = 'theme.scheme';
const store = createMmkvStore('reliance.preferences');

/** Rétablit au lancement le thème choisi ; à défaut, celui du téléphone est suivi. */
export function applySavedTheme(): void {
  const saved = store.getString(KEY);
  if (saved === 'dark' || saved === 'light') Appearance.setColorScheme(saved);
}

export function chooseTheme(scheme: ColorScheme): void {
  store.set(KEY, scheme);
  Appearance.setColorScheme(scheme);
}
