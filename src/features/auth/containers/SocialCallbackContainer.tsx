import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { describeError, normalizeError } from '@/core/errors';
import { useSessionActions, type SessionUser } from '@/core/session';
import { Banner, BrandLoader, Button, Screen } from '@/shared/ui';

import { useExchangeSocialCode, type SocialAuthDeps } from '../hooks/useSocialAuth';
import type { SocialExchangePayload } from '../api/socialApi';
import { LoginView } from '../ui/LoginView';

type Step = 'loading' | 'twoFactor' | 'failed';

export interface SocialCallbackContainerProps {
  social: SocialAuthDeps;
  /** Code éphémère porté par le lien de retour. */
  code?: string;
  /** Motif d'échec porté par le lien de retour. */
  error?: string;
  /** La session est ouverte. */
  onSignedIn: (user: SessionUser, created: boolean) => void;
  onAbort: () => void;
}

/**
 * Retour de Google ou d'Apple : ouvre la session, après saisie éventuelle du code de double
 * authentification. Les comptes ne se créent que sur le site : une première venue y est renvoyée.
 */
export function SocialCallbackContainer(props: SocialCallbackContainerProps) {
  const { t } = useTranslation();
  const { signIn } = useSessionActions();
  const exchange = useExchangeSocialCode();
  const { attempts } = props.social;
  const [attempt] = useState(() => attempts.read());
  const usable = Boolean(props.code && attempt && !props.error);
  const [step, setStep] = useState<Step>(usable ? 'loading' : 'failed');
  const [message, setMessage] = useState<string | null>(() => {
    if (usable) return null;
    return t(
      props.error === 'cancelled' || props.error === 'failed'
        ? `auth:social.errors.${props.error}`
        : 'auth:social.errors.expired',
    );
  });

  const submit = async (extra: Pick<SocialExchangePayload, 'two_factor_code'>) => {
    if (!props.code || !attempt) return;
    setMessage(null);
    try {
      const { user, created } = await exchange.mutateAsync({
        code: props.code,
        secret: attempt.secret,
        ...extra,
      });
      attempts.clear();
      signIn(user);
      props.onSignedIn(user, created);
    } catch (cause) {
      const error = normalizeError(cause);
      if (error.status === 409) {
        setStep('failed');
        setMessage(t('auth:social.errors.noAccount'));
      } else if (error.kind === 'twoFactorRequired') {
        setStep('twoFactor');
      } else if (error.kind === 'unauthenticated') {
        setMessage(t('auth:login.twoFactorInvalid'));
      } else {
        setStep('failed');
        setMessage(
          // 422 : lien de retour altéré.
          error.status === 410 || error.status === 422
            ? t('auth:social.errors.expired')
            : error.kind === 'forbidden' && error.serverMessage
              ? error.serverMessage
              : describeError(error, t),
        );
      }
    }
  };

  // Le code ne vaut qu'une fois : un seul envoi à l'ouverture, même si l'effet est rejoué.
  const sent = useRef(false);
  useEffect(() => {
    if (!usable || sent.current) return;
    sent.current = true;
    void submit({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (step === 'twoFactor') {
    return (
      <LoginView
        step="twoFactor"
        submitting={exchange.isPending}
        formError={message}
        onSubmitCredentials={() => undefined}
        onSubmitCode={(code) => void submit({ two_factor_code: code })}
        onBackToCredentials={props.onAbort}
        onForgotPassword={() => undefined}
      />
    );
  }
  return (
    <Screen testID="retour-social" scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 20 }}>
        {step === 'failed' ? (
          <>
            {message ? <Banner tone="danger" message={message} /> : null}
            <Button label={t('auth:social.back')} size="lg" full onPress={props.onAbort} />
          </>
        ) : (
          <View style={{ alignItems: 'center' }}>
            <BrandLoader label={t('auth:social.opening')} />
          </View>
        )}
      </View>
    </Screen>
  );
}
