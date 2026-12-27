import { act } from '@testing-library/react-native';

import { createRealtimeService } from '@/core/realtime';
import { createSessionStore } from '@/core/session';
import { billingKeys } from '@/features/billing';
import { chatKeys } from '@/features/chat';
import { kycKeys } from '@/features/kyc';
import { missionsKeys } from '@/features/missions';
import { notificationsKeys } from '@/features/notifications';
import { walletKeys } from '@/features/wallet';
import { matchingKeys } from '@/features/matching';
import { createFakeRealtimeClient } from '@/test/fakeRealtime';
import { buildSessionUser } from '@/test/fixtures/users';
import { renderWithProviders } from '@/test/render';

import { RealtimeBridge } from './RealtimeBridge';

describe('RealtimeBridge', () => {
  it('rafraîchit la session à la décision de changement de rôle', async () => {
    const fake = createFakeRealtimeClient();
    const realtime = createRealtimeService(() => fake.client);
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('client', { id: 'u1' }));
    realtime.start();
    const restore = jest.fn(async () => 'authenticated' as const);

    await renderWithProviders(<RealtimeBridge />, {
      realtime,
      sessionStore,
      sessionActions: { restore },
    });
    await act(async () => {
      fake.channels
        .get('user.u1')
        ?.emit('RoleUpgradeDecision', { decision: 'approved', type: 'role_upgrade' });
    });

    expect(restore).toHaveBeenCalledTimes(1);
  });

  it('relit les justificatifs à la décision KYC', async () => {
    const fake = createFakeRealtimeClient();
    const realtime = createRealtimeService(() => fake.client);
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('technicien', { id: 'u1' }));
    realtime.start();

    const { queryClient } = await renderWithProviders(<RealtimeBridge />, {
      realtime,
      sessionStore,
    });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      fake.channels.get('user.u1')?.emit('KycStatusChanged', {
        status: 'approved',
        rejection_reason: null,
        type: 'kyc_status',
      });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: kycKeys.all });
  });

  it('relit les propositions à la réception d’une proposition', async () => {
    const fake = createFakeRealtimeClient();
    const realtime = createRealtimeService(() => fake.client);
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('technicien', { id: 'u1' }));
    realtime.start();

    const { queryClient } = await renderWithProviders(<RealtimeBridge />, {
      realtime,
      sessionStore,
    });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      fake.channels.get('proposals.u1')?.emit('ProposalCreated', { id: 'p1' });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: matchingKeys.all });
  });

  it('relit la facturation à la réception d’un devis', async () => {
    const fake = createFakeRealtimeClient();
    const realtime = createRealtimeService(() => fake.client);
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('client', { id: 'u1' }));
    realtime.start();

    const { queryClient } = await renderWithProviders(<RealtimeBridge />, {
      realtime,
      sessionStore,
    });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      fake.channels.get('quotes.u1')?.emit('QuoteSubmitted', { quote_id: 'q1' });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: billingKeys.all });
  });

  it('relit les notifications à la réception d’une notification', async () => {
    const fake = createFakeRealtimeClient();
    const realtime = createRealtimeService(() => fake.client);
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('client', { id: 'u1' }));
    realtime.start();

    const { queryClient } = await renderWithProviders(<RealtimeBridge />, {
      realtime,
      sessionStore,
    });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      fake.channels.get('notifications.u1')?.emit('NotificationCreated', { id: 'n1' });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: notificationsKeys.all });
    // La messagerie et le suivi ouverts se mettent à jour sans attendre.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: chatKeys.all });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: missionsKeys.all });
  });

  it('relit le portefeuille à la mise à jour du solde', async () => {
    const fake = createFakeRealtimeClient();
    const realtime = createRealtimeService(() => fake.client);
    const sessionStore = createSessionStore();
    sessionStore.getState().setAuthenticated(buildSessionUser('technicien', { id: 'u1' }));
    realtime.start();

    const { queryClient } = await renderWithProviders(<RealtimeBridge />, {
      realtime,
      sessionStore,
    });
    const invalidate = jest.spyOn(queryClient, 'invalidateQueries');
    await act(async () => {
      fake.channels.get('wallet.u1')?.emit('BalanceUpdated', { balance: 1000 });
    });

    expect(invalidate).toHaveBeenCalledWith({ queryKey: walletKeys.all });
  });
});
