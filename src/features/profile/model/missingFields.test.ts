import { apiUserSchema } from '@/core/session';

import { missingFields } from './missingFields';

const account = (extra: object) =>
  apiUserSchema.parse({ id: '1', name: 'Awa', email: 'awa@example.test', ...extra });

describe('missingFields', () => {
  it('ne demande rien à un profil complet, même doté de compléments vides', () => {
    expect(missingFields(account({ phone: '690000000', meta: [] }), 'client')).toEqual([]);
  });

  it('relève le nom non transmis, le téléphone et le nom d’agence', () => {
    const incomplete = account({ meta: { name_missing: true } });
    expect(missingFields(incomplete, 'client')).toEqual(['name', 'phone']);
    expect(missingFields(incomplete, 'agence')).toEqual(['name', 'phone', 'agencyName']);
  });
});
