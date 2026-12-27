import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useResponsive } from '@/core/responsive';
import { useTheme } from '@/core/theme';

import { OfflineBanner } from './OfflineBanner';
import { TAB_BAR_CLEARANCE } from './TabBar';

export interface ScreenProps {
  children: ReactNode;
  /** Contenu défilant (par défaut). */
  scroll?: boolean;
  /** Applique la gouttière de l'écran au contenu. */
  padded?: boolean;
  /** Réserve la place de la barre d'onglets flottante. */
  withTabBar?: boolean;
  /** Zone fixe sous le contenu (bouton principal d'un formulaire). */
  footer?: ReactNode;
  /** Le contenu descend jusqu'au bas de l'écran et gère lui-même la zone sûre inférieure. */
  bleedBottom?: boolean;
  /** Tirer pour rafraîchir (contenu défilant seulement). */
  onRefresh?: () => void;
  refreshing?: boolean;
  /** Le contenu monte sous la barre d'état, dont les icônes passent en clair (en-tête sombre). */
  darkHeader?: boolean;
  /** Le contenu (carte) monte sous la barre d'état, sans changer la teinte de ses icônes. */
  bleedTop?: boolean;
  /** Icônes claires de la barre d'état sur un fond sombre imposé. */
  lightStatusBar?: boolean;
  /** Fond imposé (prise de vue). */
  backgroundColor?: string;
  testID?: string;
}

/**
 * Cadre d'un écran : fond du thème, marge de la zone sûre, contenu centré et borné sur
 * tablette. La barre d'état reste celle du système.
 */
export function Screen({
  children,
  scroll = true,
  padded = false,
  withTabBar = false,
  footer,
  bleedBottom = false,
  onRefresh,
  refreshing = false,
  darkHeader = false,
  bleedTop = false,
  lightStatusBar = false,
  backgroundColor,
  testID,
}: ScreenProps) {
  const theme = useTheme();
  const { gutter, maxContentWidth } = useResponsive();
  const insets = useSafeAreaInsets();
  const column = {
    width: '100%' as const,
    maxWidth: maxContentWidth,
    alignSelf: 'center' as const,
    paddingHorizontal: padded ? gutter : 0,
  };
  const background = backgroundColor ?? theme.colors.background;
  const bottomSpace = bleedBottom
    ? 0
    : withTabBar
      ? TAB_BAR_CLEARANCE + insets.bottom
      : footer
        ? 16
        : 24 + insets.bottom;

  return (
    // Bord à bord, Android ne réduit plus la fenêtre à l'ouverture du clavier : sans cette marge, la
    // saisie d'un message et les pieds de formulaire passeraient dessous.
    <KeyboardAvoidingView
      behavior="padding"
      testID={testID}
      style={{
        flex: 1,
        backgroundColor: background,
        paddingTop: darkHeader || bleedTop ? 0 : insets.top,
      }}
    >
      {/* Icônes de la barre d'état contrastées avec le thème affiché (relevé sur appareil). */}
      <StatusBar
        style={darkHeader || lightStatusBar || theme.scheme === 'dark' ? 'light' : 'dark'}
      />
      <OfflineBanner />
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={[theme.colors.primary]}
                tintColor={theme.colors.primary}
              />
            ) : undefined
          }
          contentContainerStyle={[column, { flexGrow: 1, paddingBottom: bottomSpace }]}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[column, { flex: 1, paddingBottom: bottomSpace }]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: theme.colors.border,
            backgroundColor: background,
          }}
        >
          <View
            style={[
              column,
              { paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 14 + insets.bottom },
            ]}
          >
            {footer}
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}
