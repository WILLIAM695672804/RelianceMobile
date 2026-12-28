import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';

import { login } from '../api/authApi';
import { trustedDevice } from '../model/trustedDevice';
import { buildApiUser } from '@/test/fixtures/users';

describe('appareil reconnu', () => {
  it('conserve le jeton remis après un code, par compte et sans égard à la casse', async () => {
    const client = axios.create({ baseURL: 'http://api.test/api/v1' });
    const mock = new MockAdapter(client);
    mock
      .onPost('/auth/login')
      .reply(200, { message: 'ok', user: buildApiUser('client'), device_token: 'jeton' });

    await login(client, { email: 'Alice@example.test', password: 'x', code: '123456' }, (token) =>
      trustedDevice.save('Alice@example.test', token),
    );

    expect(trustedDevice.read(' alice@example.test')).toBe('jeton');
    expect(trustedDevice.read('bob@example.test')).toBeUndefined();
  });
});
