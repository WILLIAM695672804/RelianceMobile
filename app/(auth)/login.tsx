import { router } from 'expo-router';

import { openLegal } from '@/bootstrap/openLegal';
import { openSignUp, signUpUrl } from '@/bootstrap/openSignUp';
import { LoginContainer } from '@/features/auth';

/** Google et Apple sont gelés : transmettre `social={socialAuth}` suffit à les rétablir. */
export default function LoginRoute() {
  return (
    <LoginContainer
      onForgotPassword={() => router.push('/forgot-password')}
      onRegister={signUpUrl ? openSignUp : undefined}
      onLegal={openLegal}
    />
  );
}
