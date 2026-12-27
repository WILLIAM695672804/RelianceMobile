import { screen, userEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import quoteAcceptError from '@/test/fixtures/billing/quote-accept-error.json';
import quoteAccepted from '@/test/fixtures/billing/quote-accepted.json';
import quotes from '@/test/fixtures/billing/quotes.json';
import requestDetail from '@/test/fixtures/requests/request-detail.json';
import { renderWithProviders } from '@/test/render';

import { billingTranslations } from '../i18n';
import { quoteListResponseSchema } from '../schemas/billingSchemas';
import { ClientQuoteContainer, pendingQuote, quoteLines } from './ClientQuoteContainer';

const parsed = quoteListResponseSchema.parse(quotes).data;
const LATEST = parsed[0]!;
const REQUEST_ID = 'r1';
const labels = { flat: 'Intervention', other: 'Autres prestations' };

describe('quoteLines', () => {
  it('reprend la ventilation qui couvre le total', () => {
    expect(quoteLines(parsed[1]!, labels).map((line) => line.unitPrice)).toEqual([12000, 6000]);
  });

  it('se replie sur une ligne forfaitaire sans ventilation', () => {
    expect(quoteLines(LATEST, labels)).toEqual([
      { label: 'Intervention', quantity: 1, unitPrice: 25000 },
    ]);
  });

  it('complète une ventilation partielle par une ligne d’écart', () => {
    const partial = { ...LATEST, breakdown: [{ label: 'Pièces', amount: 5000 }] };
    expect(quoteLines(partial, labels).at(-1)).toEqual({
      label: 'Autres prestations',
      quantity: 1,
      unitPrice: 20000,
    });
  });
});

it('pendingQuote retient le plus récent des devis envoyés', () => {
  expect(pendingQuote(parsed)?.id).toBe(LATEST.id);
  expect(pendingQuote(parsed.map((quote) => ({ ...quote, status: 'accepted' })))).toBeNull();
});

async function setup(list: unknown = quotes) {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onGet(`/requests/${REQUEST_ID}/quotes`).reply(200, list);
  mock.onGet(`/requests/${REQUEST_ID}`).reply(200, requestDetail);
  const props = {
    onBack: jest.fn(),
    onAccepted: jest.fn(),
    onTopUp: jest.fn(),
    onCancelMission: jest.fn(),
  };
  await renderWithProviders(<ClientQuoteContainer requestId={REQUEST_ID} {...props} />, {
    api,
    translations: [billingTranslations],
  });
  return { mock, props, user: userEvent.setup() };
}

describe('ClientQuoteContainer', () => {
  it('accepte le devis après adhésion aux conditions', async () => {
    const { mock, props, user } = await setup();
    mock.onPost(`/quotes/${LATEST.id}/accept`).reply(200, quoteAccepted);

    await user.press(
      await screen.findByRole('checkbox', {
        name: 'J’accepte les conditions et la signature électronique.',
      }),
    );
    await user.press(screen.getByRole('button', { name: 'Signer et bloquer' }));

    await waitFor(() => expect(props.onAccepted).toHaveBeenCalled());
  });

  it('signale un refus du serveur sans quitter le devis', async () => {
    const { mock, props, user } = await setup();
    mock.onPost(`/quotes/${LATEST.id}/accept`).reply(422, quoteAcceptError);

    await user.press(
      await screen.findByRole('checkbox', {
        name: 'J’accepte les conditions et la signature électronique.',
      }),
    );
    await user.press(screen.getByRole('button', { name: 'Signer et bloquer' }));

    expect(await screen.findByText(quoteAcceptError.message)).toBeOnTheScreen();
    expect(props.onAccepted).not.toHaveBeenCalled();
  });

  it('propose la recharge lorsque le solde ne couvre pas le devis', async () => {
    const { mock, props, user } = await setup();
    const message = 'Solde insuffisant : rechargez votre portefeuille.';
    mock.onPost(`/quotes/${LATEST.id}/accept`).reply(402, { message });

    await user.press(
      await screen.findByRole('checkbox', {
        name: 'J’accepte les conditions et la signature électronique.',
      }),
    );
    await user.press(screen.getByRole('button', { name: 'Signer et bloquer' }));

    expect(await screen.findByText(message)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Recharger' }));
    expect(props.onTopUp).toHaveBeenCalled();
    expect(props.onAccepted).not.toHaveBeenCalled();
  });

  it('refuse le devis puis propose d’attendre un autre devis ou d’annuler', async () => {
    const { mock, props, user } = await setup();
    mock.onPost(`/quotes/${LATEST.id}/reject`).reply(200, { message: 'ok', data: LATEST });
    await screen.findByRole('button', { name: 'Refuser' });
    mock
      .onGet(`/requests/${REQUEST_ID}/quotes`)
      .reply(200, { data: [{ ...quotes.data[0], status: 'rejected' }] });

    await user.press(screen.getByRole('button', { name: 'Refuser' }));

    expect((await screen.findAllByText('Devis refusé')).length).toBeGreaterThan(0);
    await user.press(screen.getByRole('button', { name: 'Annuler la mission' }));
    expect(props.onCancelMission).toHaveBeenCalled();
  });

  it('négocie : montant inférieur exigé, puis attente du technicien', async () => {
    const { mock, user } = await setup();
    const countered = { ...quotes.data[0], status: 'countered', counter_amount: '20000.00' };
    mock.onPost(`/quotes/${LATEST.id}/negotiate`).reply(200, { data: countered });

    await user.press(await screen.findByRole('button', { name: 'Négocier le prix' }));
    await user.type(screen.getByLabelText('Montant proposé (FCFA)'), '25000');
    await user.press(screen.getByRole('button', { name: 'Envoyer ma proposition' }));
    expect(
      await screen.findByText('Proposez un montant inférieur à celui du devis.'),
    ).toBeOnTheScreen();
    expect(mock.history.post).toHaveLength(0);

    mock.onGet(`/requests/${REQUEST_ID}/quotes`).reply(200, { data: [countered] });
    await user.clear(screen.getByLabelText('Montant proposé (FCFA)'));
    await user.type(screen.getByLabelText('Montant proposé (FCFA)'), '20000');
    await user.press(screen.getByRole('button', { name: 'Envoyer ma proposition' }));

    expect(await screen.findByText('Négociation en cours')).toBeOnTheScreen();
    expect(JSON.parse(mock.history.post[0]!.data as string)).toEqual({
      amount: 20000,
      message: null,
    });
  });
});
