import { router } from 'expo-router';

import { useSession } from '@/core/session';
import { InboxContainer } from '@/features/chat';
import { AccountContainer } from '@/features/profile';
import { WalletContainer } from '@/features/wallet';

import { appVersion } from '../appVersion';
import { chooseTheme } from '../themePreference';
import { PROFILE_HREF } from './ProfileRoute';

/** Onglet « Messages », commun aux trois rôles. */
export function InboxTab() {
  const role = useSession((state) => state.user?.role ?? null);
  return (
    <InboxContainer
      onOpen={(id) => router.push({ pathname: '/conversations/[id]', params: { id } })}
      // Une conversation a toujours un interlocuteur : le client le choisit dans l'annuaire.
      onNew={role === 'client' ? () => router.push('/client/annuaire') : undefined}
    />
  );
}

/** Onglet « Portefeuille » / « Gains ». */
export function WalletTab() {
  return (
    <WalletContainer
      onTopUp={() => router.push('/wallet/recharge')}
      onWithdraw={() => router.push('/wallet/withdraw')}
      onMovement={(id) => router.push({ pathname: '/wallet/transactions/[id]', params: { id } })}
    />
  );
}

/** Onglet « Profil », commun aux trois rôles. */
export function AccountTab() {
  return (
    <AccountContainer
      appVersion={appVersion}
      onThemeChange={chooseTheme}
      onOpen={(destination) => router.push(PROFILE_HREF[destination])}
    />
  );
}
