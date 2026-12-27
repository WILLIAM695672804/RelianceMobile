import type { ApiUser, Role } from '@/core/session';

export type MissingField = 'name' | 'phone' | 'agencyName';

/** Informations de profil restant à renseigner, notamment après une inscription par Google ou Apple. */
export function missingFields(account: ApiUser, role: Role): MissingField[] {
  const missing: MissingField[] = [];
  if (account.meta?.name_missing) missing.push('name');
  if (!account.phone) missing.push('phone');
  if (role === 'agence' && !account.meta?.agency_name) missing.push('agencyName');
  return missing;
}
