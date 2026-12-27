import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';
import MockAdapter from 'axios-mock-adapter';
import { Linking } from 'react-native';

import { createMemoryStore } from '@/core/storage';
import loginSuccess from '@/test/fixtures/auth/login-success.json';
import { createTestProviders } from '@/test/render';

import { authTranslations } from '../i18n';
import { createSocialAttemptStore, type SocialAttempt } from '../model/socialAttempt';
import { LoginContainer } from './LoginContainer';
import { SocialCallbackContainer } from './SocialCallbackContainer';

const START = '/auth/social/google/start';
const EXCHANGE = '/auth/social/exchange';
const ready = { ...loginSuccess, created: false };

function setup(attempt?: SocialAttempt) {
  const providers = createTestProviders({ translations: [authTranslations] });
  const mock = new MockAdapter(providers.api);
  const attempts = createSocialAttemptStore(createMemoryStore());
  if (attempt) attempts.save(attempt);
  const bodies = () => mock.history.post.map((call) => JSON.parse(call.data as string) as unknown);
  return {
    ...providers,
    mock,
    attempts,
    bodies,
    social: { attempts, scheme: 'reliance' },
    user: userEvent.setup(),
  };
}

async function openCallback(
  context: ReturnType<typeof setup>,
  params: { code?: string; error?: string } = { code: 'c' },
) {
  const onSignedIn = jest.fn();
  const onAbort = jest.fn();
  await render(
    <SocialCallbackContainer
      social={context.social}
      {...params}
      onSignedIn={onSignedIn}
      onAbort={onAbort}
    />,
    { wrapper: context.TestProviders },
  );
  return { onSignedIn, onAbort };
}

describe('départ vers le fournisseur', () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  beforeEach(() => openURL.mockClear());

  it('ouvre Google depuis la connexion et conserve le secret', async () => {
    const context = setup();
    context.mock.onGet('/auth/social/providers').reply(200, { providers: ['google', 'autre'] });
    context.mock.onPost(START).reply(200, { url: 'https://accounts.example.test/a', secret: 's' });
    await render(
      <LoginContainer
        onForgotPassword={jest.fn()}
        onRegister={jest.fn()}
        social={context.social}
      />,
      { wrapper: context.TestProviders },
    );

    await context.user.press(await screen.findByRole('button', { name: 'Continuer avec Google' }));

    await waitFor(() => expect(openURL).toHaveBeenCalledWith('https://accounts.example.test/a'));
    expect(context.bodies()).toEqual([{ scheme: 'reliance' }]);
    expect(context.attempts.read()).toEqual({ secret: 's' });
    expect(screen.queryByRole('button', { name: 'Continuer avec Apple' })).toBeNull();
  });

  it('gèle les boutons tant que la connexion sociale est suspendue', async () => {
    const context = setup();
    await render(<LoginContainer onForgotPassword={jest.fn()} />, {
      wrapper: context.TestProviders,
    });
    for (const name of ['Continuer avec Google', 'Continuer avec Apple']) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
      await context.user.press(screen.getByRole('button', { name }));
    }
    expect(openURL).not.toHaveBeenCalled();
    expect(context.mock.history.get).toHaveLength(0);
    // Sans site configuré, aucune création de compte n'est proposée.
    expect(screen.queryByText('Créer un compte')).toBeNull();
  });
});

describe('SocialCallbackContainer', () => {
  it('ouvre la session et oublie la tentative', async () => {
    const context = setup({ secret: 's' });
    context.mock.onPost(EXCHANGE).reply(200, ready);
    const { onSignedIn } = await openCallback(context);

    await waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1));
    expect(context.sessionActions.signIn).toHaveBeenCalledTimes(1);
    expect(context.bodies()).toEqual([{ code: 'c', secret: 's' }]);
    expect(context.attempts.read()).toBeNull();
  });

  it('renvoie une première venue vers le site', async () => {
    const context = setup({ secret: 's' });
    context.mock.onPost(EXCHANGE).reply(409, { reason: 'role_required' });
    const { onSignedIn } = await openCallback(context);

    expect(await screen.findByText(/Créez-le d’abord sur le site Reliance/)).toBeOnTheScreen();
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it('exige le code de double authentification', async () => {
    const context = setup({ secret: 's' });
    context.mock
      .onPost(EXCHANGE)
      .replyOnce(403, { requires_2fa: true })
      .onPost(EXCHANGE)
      .replyOnce(401, {})
      .onPost(EXCHANGE)
      .replyOnce(200, ready);
    const { onSignedIn } = await openCallback(context);

    await fireEvent.changeText(await screen.findByLabelText('Code de vérification'), '123456');
    await context.user.press(screen.getByRole('button', { name: 'Vérifier' }));
    expect(await screen.findByText('Code de vérification invalide.')).toBeOnTheScreen();

    await context.user.press(screen.getByRole('button', { name: 'Vérifier' }));
    await waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1));
    expect(context.bodies()[2]).toEqual({ code: 'c', secret: 's', two_factor_code: '123456' });
  });

  it.each([
    ['annulation', { error: 'cancelled' }, 'Connexion annulée.'],
    ['motif inconnu', { error: 'autre' }, 'Cette tentative de connexion a expiré. Recommencez.'],
  ])('explique un retour sans code (%s)', async (_label, params, message) => {
    const context = setup({ secret: 's' });
    const { onAbort } = await openCallback(context, params);

    expect(await screen.findByText(message)).toBeOnTheScreen();
    await context.user.press(screen.getByRole('button', { name: 'Retour à la connexion' }));
    expect(onAbort).toHaveBeenCalledTimes(1);
    expect(context.mock.history.post).toHaveLength(0);
  });

  it('refuse un lien reçu sans tentative en cours', async () => {
    const context = setup();
    await openCallback(context);
    expect(
      await screen.findByText('Cette tentative de connexion a expiré. Recommencez.'),
    ).toBeOnTheScreen();
    expect(context.mock.history.post).toHaveLength(0);
  });

  it('affiche le motif d’un refus du serveur', async () => {
    const context = setup({ secret: 's' });
    context.mock.onPost(EXCHANGE).reply(403, { message: 'Compte désactivé', reason: 'disabled' });
    await openCallback(context);
    expect(await screen.findByText('Compte désactivé')).toBeOnTheScreen();
  });
});
