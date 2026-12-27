import { screen, userEvent, waitFor } from '@testing-library/react-native';
import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import { requestsTranslations } from '@/features/requests';
import clientMission from '@/test/fixtures/missions/client-mission.json';
import requestDetail from '@/test/fixtures/requests/request-detail.json';
import { renderWithProviders } from '@/test/render';

import { missionsTranslations } from '../i18n';
import { CancelRequestContainer } from './CancelRequestContainer';

async function setup(jobStatus: string | null, travelPaid = true) {
  const api = axios.create({ baseURL: 'http://api.test/api/v1' });
  const mock = new MockAdapter(api);
  mock.onGet('/requests/r1').reply(200, {
    data: {
      ...requestDetail.data,
      status: 'assigned',
      travel: { status: 'held', amount: 2000 },
      settlement: { status: 'held', amount: 15000, invoice_id: 'f1' },
    },
  });
  mock
    .onGet('/mission/active')
    .reply(200, { data: { ...clientMission.data, job_status: jobStatus } });
  mock
    .onPost('/requests/r1/cancel')
    .reply(200, { data: { status: 'cancelled', travel_paid: travelPaid } });
  const onDone = jest.fn();
  await renderWithProviders(
    <CancelRequestContainer requestId="r1" onBack={jest.fn()} onDone={onDone} />,
    { api, translations: [missionsTranslations, requestsTranslations] },
  );
  return { mock, onDone, user: userEvent.setup() };
}

describe('CancelRequestContainer', () => {
  it('annonce le transport dû et le montant rendu, puis annule', async () => {
    const { mock, onDone, user } = await setup('arrived');

    await user.press(await screen.findByRole('radio', { name: /Pas d’accord sur le prix/ }));
    expect(screen.getByText(/son transport \(2.000 FCFA\) lui sera versé/)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Continuer' }));
    expect(screen.getByText(/17.000 FCFA/)).toBeOnTheScreen();
    expect(screen.getByText(/15.000 FCFA/)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Confirmer l’annulation' }));

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(JSON.parse(mock.history.post[0]!.data as string)).toEqual({
      reason: 'Pas d’accord sur le prix',
    });
  });

  it('rend tout avant le déplacement', async () => {
    const { user } = await setup('pending', false);

    await user.press(await screen.findByRole('radio', { name: /Autre raison/ }));
    expect(screen.queryByText(/lui sera versé/)).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Continuer' }));
    expect(screen.getAllByText(/17.000 FCFA/)).toHaveLength(2);
  });

  it('renvoie au litige une fois les travaux commencés', async () => {
    await setup('in_progress');
    expect(await screen.findByText('Travaux commencés')).toBeOnTheScreen();
  });
});
