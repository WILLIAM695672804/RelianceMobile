import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { describeError, normalizeError } from '@/core/errors';
import { useSession } from '@/core/session';
import type { LoginPayload } from '../api/authApi';
import { useLogin } from '../hooks/useAuthMutations';
import { useSocialProviders, useStartSocial, type SocialAuthDeps } from '../hooks/useSocialAuth';
import type { LoginFormValues } from '../schemas/authSchemas';
import { SOCIAL_PROVIDERS } from '../schemas/socialSchemas';
import { LoginView, type LoginViewProps } from '../ui/LoginView';

export interface LoginContainerProps {
  onForgotPassword: () => void;
  /** Ouvre la création de compte sur le site ; absente, le lien est masqué. */
  onRegister?: () => void;
  onLegal?: (kind: 'terms' | 'privacy') => void;
  onBack?: () => void;
  /** Connexion par Google et Apple ; absente, les boutons sont affichés mais gelés. */
  social?: SocialAuthDeps;
}

/** Connexion branchée sur l'API, double authentification comprise. */
export function LoginContainer({
  onForgotPassword,
  onRegister,
  onLegal,
  onBack,
  social,
}: LoginContainerProps) {
  const { t } = useTranslation();
  const expired = useSession((state) => state.expired);
  const acknowledgeExpiry = useSession((state) => state.acknowledgeExpiry);
  const login = useLogin();
  const start = useStartSocial(social);
  const providers = useSocialProviders(social !== undefined);
  const [pending, setPending] = useState<LoginFormValues | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<LoginViewProps['fieldErrors']>();

  const submit = async (payload: LoginPayload) => {
    setFormError(null);
    setFieldErrors(undefined);
    acknowledgeExpiry();
    try {
      await login.mutateAsync(payload);
    } catch (error) {
      const appError = normalizeError(error);
      if (appError.kind === 'twoFactorRequired') {
        setPending({
          email: payload.email,
          password: payload.password,
          remember: payload.remember ?? true,
        });
      } else if (appError.kind === 'unauthenticated') {
        setFormError(
          t(payload.code ? 'auth:login.twoFactorInvalid' : 'auth:login.invalidCredentials'),
        );
      } else if (appError.kind === 'forbidden') {
        setFormError(t('auth:login.accountDisabled'));
      } else if (appError.kind === 'validation') {
        setFieldErrors({
          email: appError.fieldErrors.email?.[0],
          password: appError.fieldErrors.password?.[0],
        });
        if (appError.fieldErrors.code?.[0]) setFormError(appError.fieldErrors.code[0]);
      } else {
        setFormError(describeError(appError, t));
      }
    }
  };

  return (
    <LoginView
      step={pending ? 'twoFactor' : 'credentials'}
      submitting={login.isPending}
      formError={formError}
      fieldErrors={fieldErrors}
      sessionExpired={expired}
      onSubmitCredentials={(values) => void submit(values)}
      onSubmitCode={(code) => (pending ? void submit({ ...pending, code }) : undefined)}
      onBackToCredentials={() => {
        setPending(null);
        setFormError(null);
      }}
      onForgotPassword={onForgotPassword}
      onRegister={onRegister}
      social={{
        providers: social ? providers : SOCIAL_PROVIDERS,
        frozen: !social,
        pending: start.isPending ? start.variables.provider : null,
        onPress: (provider) => {
          setFormError(null);
          acknowledgeExpiry();
          start.mutate(
            { provider },
            { onError: (error) => setFormError(describeError(normalizeError(error), t)) },
          );
        },
      }}
      onLegal={onLegal}
      onBack={onBack}
    />
  );
}
