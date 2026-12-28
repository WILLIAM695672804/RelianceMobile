/**
 * Feature `auth` — connexion (E02), mot de passe oublié (E04),
 * vérification de l'adresse électronique et double authentification.
 *
 * La session elle-même (restauration, expiration, déconnexion) relève de `@/core/session` ;
 * cette feature n'en expose que les opérations déclenchées par l'utilisateur.
 * @packageDocumentation
 */

export { authKeys } from './hooks/authKeys';
export { useAccount, useTwoFactorSetupRequired } from './hooks/useAccount';
export {
  useDisableTwoFactor,
  useEnableTwoFactor,
  useForgotPassword,
  useGenerateTwoFactor,
  useLogin,
  useLogout,
  useResendVerification,
  useResetPassword,
} from './hooks/useAuthMutations';
export { authTranslations } from './i18n';
export { createOnboardingFlag, type OnboardingFlag } from './model/onboardingSeen';
export {
  ForgotPasswordContainer,
  type ForgotPasswordContainerProps,
} from './containers/ForgotPasswordContainer';
export { LoginContainer, type LoginContainerProps } from './containers/LoginContainer';
export {
  SocialCallbackContainer,
  type SocialCallbackContainerProps,
} from './containers/SocialCallbackContainer';
export type { SocialAuthDeps } from './hooks/useSocialAuth';
export { createSocialAttemptStore } from './model/socialAttempt';
export type { LoginPayload, ResetPasswordPayload, TwoFactorSetup } from './api/authApi';
export { LoginView, type LoginStep, type LoginViewProps } from './ui/LoginView';
export { OnboardingView, type OnboardingViewProps } from './ui/OnboardingView';
export { ForgotPasswordView, type ForgotPasswordViewProps } from './ui/ForgotPasswordView';
