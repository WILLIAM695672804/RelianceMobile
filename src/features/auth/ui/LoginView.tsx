import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { MIN_TOUCH_TARGET } from '@/core/responsive';
import { Banner, Button, Field, Screen, Text } from '@/shared/ui';

import { loginFormSchema, twoFactorCodeSchema, type LoginFormValues } from '../schemas/authSchemas';
import { AuthHeader } from './AuthHeader';
import { CheckRow } from './CheckRow';
import { LegalLinks } from './LegalLinks';
import { SocialButtons, type SocialButtonsProps } from './SocialButtons';

export type LoginStep = 'credentials' | 'twoFactor';

export interface LoginViewProps {
  step: LoginStep;
  submitting: boolean;
  /** Message d'échec général, déjà traduit. */
  formError?: string | null;
  /** Erreurs de champ renvoyées par le serveur (422), déjà traduites. */
  fieldErrors?: Partial<Record<keyof LoginFormValues, string>>;
  /** La session précédente a expiré. */
  sessionExpired?: boolean;
  onSubmitCredentials: (values: LoginFormValues) => void;
  onSubmitCode: (code: string) => void;
  onBackToCredentials: () => void;
  onForgotPassword: () => void;
  /** Création de compte, sur le site ; absente, le lien est masqué. */
  onRegister?: () => void;
  /** Conditions d'utilisation ou politique de confidentialité. */
  /** Connexion par Google et Apple ; absente si aucun fournisseur n'est disponible. */
  social?: SocialButtonsProps;
  onLegal?: (kind: 'terms' | 'privacy') => void;
  onBack?: () => void;
}

/** Connexion : en-tête sombre au logo, avec l'étape de double authentification. */
export function LoginView(props: LoginViewProps) {
  const { t } = useTranslation();
  const { step, formError, sessionExpired, onBack } = props;
  const twoFactor = step === 'twoFactor';

  return (
    <Screen darkHeader testID="connexion">
      <AuthHeader
        title={t(twoFactor ? 'auth:access.signIn.twoFactorTitle' : 'auth:access.signIn.title')}
        subtitle={twoFactor ? t('auth:access.signIn.twoFactorHint') : undefined}
        onBack={onBack}
        action={
          twoFactor || !props.onRegister
            ? undefined
            : { label: t('auth:access.signIn.register'), onPress: props.onRegister }
        }
      />
      <View style={{ flex: 1, paddingHorizontal: 20, paddingTop: 28, gap: 16 }}>
        {sessionExpired ? <Banner tone="warning" message={t('common:session.expired')} /> : null}
        {formError ? <Banner tone="danger" message={formError} /> : null}
        {twoFactor ? <CodeForm {...props} /> : <CredentialsForm {...props} />}
        {!twoFactor && props.social ? <SocialButtons {...props.social} /> : null}
      </View>
      {props.onLegal ? <LegalLinks onLegal={props.onLegal} /> : null}
    </Screen>
  );
}

function CredentialsForm({
  submitting,
  fieldErrors,
  onSubmitCredentials,
  onForgotPassword,
}: LoginViewProps) {
  const { t } = useTranslation();
  const form = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: '', password: '', remember: true },
  });
  const [email, password] = useWatch({ control: form.control, name: ['email', 'password'] });
  const canSubmit = email.trim().length > 0 && password.length > 0;
  const errorOf = (name: 'email' | 'password') => {
    const local = form.formState.errors[name]?.message;
    return fieldErrors?.[name] ?? (local ? t(local) : undefined);
  };

  return (
    <>
      <Controller
        control={form.control}
        name="email"
        render={({ field }) => (
          <Field
            filled
            label={t('auth:access.signIn.email')}
            icon="user"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder={t('auth:access.signIn.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={errorOf('email')}
          />
        )}
      />
      <Controller
        control={form.control}
        name="password"
        render={({ field }) => (
          <Field
            filled
            label={t('auth:access.signIn.password')}
            icon="lock"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            placeholder={t('auth:access.signIn.passwordPlaceholder')}
            secure
            autoComplete="password"
            error={errorOf('password')}
          />
        )}
      />
      <View
        style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginVertical: -6,
        }}
      >
        <Controller
          control={form.control}
          name="remember"
          render={({ field }) => (
            <CheckRow
              label={t('auth:access.signIn.remember')}
              checked={field.value}
              onChange={field.onChange}
            />
          )}
        />
        <Pressable
          accessibilityRole="link"
          onPress={onForgotPassword}
          style={{ minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' }}
        >
          <Text variant="labelStrong" tone="primary" style={{ fontSize: 14 }}>
            {t('auth:access.signIn.forgotPassword')}
          </Text>
        </Pressable>
      </View>
      <Button
        label={t('auth:access.signIn.submit')}
        size="lg"
        full
        disabled={!canSubmit}
        loading={submitting}
        onPress={() => void form.handleSubmit((values) => onSubmitCredentials(values))()}
      />
    </>
  );
}

function CodeForm({ submitting, onSubmitCode, onBackToCredentials }: LoginViewProps) {
  const { t } = useTranslation();
  const form = useForm({
    resolver: zodResolver(twoFactorCodeSchema),
    defaultValues: { code: '' },
  });
  const local = form.formState.errors.code?.message;
  return (
    <>
      <Controller
        control={form.control}
        name="code"
        render={({ field }) => (
          <Field
            filled
            label={t('auth:access.signIn.twoFactorCode')}
            icon="shield"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            error={local ? t(local) : undefined}
          />
        )}
      />
      <Button
        label={t('auth:access.signIn.twoFactorSubmit')}
        size="lg"
        full
        loading={submitting}
        onPress={() => void form.handleSubmit(({ code }) => onSubmitCode(code))()}
      />
      <Button
        label={t('auth:access.signIn.back')}
        variant="ghost"
        full
        onPress={onBackToCredentials}
      />
    </>
  );
}
