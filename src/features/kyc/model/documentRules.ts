import type { UploadFile } from '@/core/api';

/** Limites de `POST /auth/kyc/upload` : 5 Mo ; JPEG, PNG ou PDF. */
export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];

export type DocumentRefusal = 'tooLarge' | 'unsupported';

/** Motif de refus d'un fichier avant tout envoi, ou `null` s'il est recevable. */
export function refusalOf(file: UploadFile, size?: number | null): DocumentRefusal | null {
  if (!ACCEPTED_TYPES.includes(file.type.toLowerCase())) return 'unsupported';
  if (size != null && size > MAX_DOCUMENT_BYTES) return 'tooLarge';
  return null;
}
