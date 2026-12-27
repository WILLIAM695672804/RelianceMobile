import { requireOptionalNativeModule } from 'expo';

import type { PickImageResult } from './pickImage';

/**
 * Le sélecteur de fichiers est un module natif : une version installée avant son ajout ne le
 * contient pas. L'import de fichiers y est alors masqué, sans faire échouer l'application.
 */
export const canPickDocument = (): boolean =>
  requireOptionalNativeModule('ExpoDocumentPicker') !== null;

/** Ouvre le sélecteur de fichiers du système (PDF ou image). */
export async function pickDocument(): Promise<PickImageResult> {
  // Chargement différé : importé d'emblée, le module lèverait une erreur là où il est absent.

  const { getDocumentAsync } =
    require('expo-document-picker') as typeof import('expo-document-picker');
  const result = await getDocumentAsync({
    type: ['application/pdf', 'image/jpeg', 'image/png'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { status: 'canceled' };
  const isPdf = asset.name.toLowerCase().endsWith('.pdf');
  return {
    status: 'picked',
    file: {
      uri: asset.uri,
      name: asset.name,
      type: asset.mimeType ?? (isPdf ? 'application/pdf' : 'image/jpeg'),
    },
    size: asset.size,
  };
}
