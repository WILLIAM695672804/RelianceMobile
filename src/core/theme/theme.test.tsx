import { renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ThemeProvider, useTheme } from './ThemeProvider';
import { buildTheme, fontFamily, radius } from './tokens';

describe('buildTheme', () => {
  it('reprend les jetons clairs', () => {
    const theme = buildTheme('light');
    expect(theme.colors).toMatchObject({
      background: '#ffffff',
      text: '#17161f',
      textMuted: '#57556a',
      border: '#ececf1',
      primary: '#c2410c',
      onPrimary: '#ffffff',
      primaryFixed: '#fff1e6',
      onPrimaryFixed: '#9a3412',
      danger: '#ba1a1a',
    });
    expect(theme.radius).toBe(radius);
    expect(theme.radius.card).toBe(20);
  });

  it('reprend les jetons sombres', () => {
    expect(buildTheme('dark').colors).toMatchObject({
      background: '#0e0e12',
      surface: '#16161b',
      text: '#ededf2',
      primary: '#ff8a4c',
      onPrimary: '#331302',
      danger: '#ff8a80',
    });
  });

  it('accorde teintes et ombres au schéma', () => {
    expect(buildTheme('light').tint.primary).toBe('rgba(194, 65, 12, 0.10)');
    expect(buildTheme('dark').tint.primary).toBe('rgba(255, 138, 76, 0.16)');
    expect(buildTheme('light').shadow.card).toEqual({});
    expect(buildTheme('dark').shadow.card).toEqual({});
  });

  it('emploie Plus Jakarta Sans pour toutes les graisses', () => {
    expect(Object.values(fontFamily).every((name) => name.startsWith('PlusJakartaSans_'))).toBe(
      true,
    );
  });
});

describe('ThemeProvider', () => {
  it('impose le schéma demandé', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ThemeProvider scheme="dark">{children}</ThemeProvider>
    );
    const { result } = await renderHook(() => useTheme(), { wrapper });
    expect(result.current.scheme).toBe('dark');
  });

  it('fournit le thème clair par défaut hors fournisseur', async () => {
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('light');
  });
});
