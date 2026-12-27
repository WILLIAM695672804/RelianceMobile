import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { useSessionActions } from '@/core/session';
import { BRAND_INK } from '@/core/theme';
import { BrandSplash, ErrorState, Screen, SPLASH_DURATION } from '@/shared/ui';

import { useIntro } from '../intro';

/**
 * E01 — Lancement : animation de la marque pendant la restauration de la session. La navigation
 * réagit au changement de statut dès que l'animation est achevée.
 */
export function LaunchScreen() {
  const { t } = useTranslation();
  const { restore } = useSessionActions();
  const [offline, setOffline] = useState(false);
  const finishIntro = useIntro((state) => state.finish);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void restore().then((outcome) => {
      if (!cancelled && outcome === 'offline') setOffline(true);
    });
    return () => {
      cancelled = true;
    };
  }, [restore, attempt]);

  useEffect(() => {
    const timer = setTimeout(finishIntro, SPLASH_DURATION);
    return () => clearTimeout(timer);
  }, [finishIntro]);

  if (offline) {
    return (
      <Screen scroll={false} testID="lancement">
        <ErrorState
          kind="network"
          onRetry={() => {
            setOffline(false);
            setAttempt((count) => count + 1);
          }}
        />
      </Screen>
    );
  }
  return (
    <View
      testID="lancement"
      accessibilityLabel={t('common:states.loading')}
      style={{
        flex: 1,
        backgroundColor: BRAND_INK,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <StatusBar style="light" />
      <BrandSplash />
    </View>
  );
}
