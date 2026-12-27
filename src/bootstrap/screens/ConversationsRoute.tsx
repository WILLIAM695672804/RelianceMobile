import { router } from 'expo-router';

import { useSession } from '@/core/session';
import { InboxContainer } from '@/features/chat';

/** Conversations ouvertes hors des onglets (profil, notifications). */
export function ConversationsRoute() {
  const role = useSession((state) => state.user?.role ?? null);
  return (
    <InboxContainer
      onOpen={(id) => router.push({ pathname: '/conversations/[id]', params: { id } })}
      onNew={role === 'client' ? () => router.push('/client/annuaire') : undefined}
      onBack={() => router.back()}
    />
  );
}
