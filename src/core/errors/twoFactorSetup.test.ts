import { AxiosError, type AxiosResponse } from 'axios';

import { normalizeError } from './normalizeError';

it('distingue la 2FA à activer d’un simple refus d’autorisation', () => {
  const refuse = (data: object) =>
    normalizeError(
      new AxiosError('refus', 'ERR_BAD_REQUEST', undefined, {}, {
        status: 403,
        data,
        headers: {},
      } as AxiosResponse),
    ).kind;
  expect(refuse({ message: 'x', requires_2fa_setup: true })).toBe('twoFactorSetupRequired');
  expect(refuse({ message: 'x' })).toBe('forbidden');
});
