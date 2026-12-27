import { screen, userEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import accepted from '@/test/fixtures/matching/proposal-accepted.json';
import proposals from '@/test/fixtures/matching/proposals.json';
import { renderWithProviders } from '@/test/render';

import { matchingTranslations } from '../i18n';
import { IncomingRequestContainer } from './IncomingRequestContainer';

const source = proposals.data.data[0]!;

async function setup(expiresAt: string) {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  const proposal = {
    ...source,
    expires_at: expiresAt,
    message: 'Avant midi si possible',
    request: { ...source.request, photos: ['requests/photos/a.jpg'] },
  };
  mock.onGet('/proposals/my').reply(200, { data: { ...proposals.data, data: [proposal] } });
  const props = { onBack: jest.fn(), onAccepted: jest.fn() };
  await renderWithProviders(<IncomingRequestContainer proposalId={source.id} {...props} />, {
    api,
    translations: [matchingTranslations],
  });
  return { mock, ...props, user: userEvent.setup() };
}

describe('IncomingRequestContainer', () => {
  it('présente la demande complète et permet de l’accepter', async () => {
    const { mock, user, onAccepted } = await setup('2099-01-01T00:00:00Z');
    mock.onPost(`/proposals/${source.id}/accept`).reply(200, accepted);

    expect(await screen.findByText(source.request.title)).toBeOnTheScreen();
    expect(screen.getByText(source.request.description)).toBeOnTheScreen();
    expect(screen.getByText(source.request.client.name)).toBeOnTheScreen();
    expect(screen.getByText('« Avant midi si possible »')).toBeOnTheScreen();
    await user.press(screen.getByLabelText('Agrandir la photo 1'));
    await user.press(screen.getByLabelText('Fermer la photo'));

    await user.press(screen.getByRole('button', { name: 'Accepter' }));
    await waitFor(() => expect(onAccepted).toHaveBeenCalledTimes(1));
  });

  it('signale une demande expirée', async () => {
    const { user, onBack } = await setup('2020-01-01T00:00:00Z');
    expect(await screen.findByText('Demande indisponible')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Retour aux demandes' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
