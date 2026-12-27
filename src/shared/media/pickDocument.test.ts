import * as DocumentPicker from 'expo-document-picker';

import { pickDocument } from './pickDocument';

jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));

describe('pickDocument', () => {
  it('renvoie le PDF choisi et sa taille', async () => {
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file:///cache/casier.pdf', name: 'casier.pdf', size: 42, lastModified: 0 }],
    });
    await expect(pickDocument()).resolves.toEqual({
      status: 'picked',
      file: { uri: 'file:///cache/casier.pdf', name: 'casier.pdf', type: 'application/pdf' },
      size: 42,
    });
  });

  it('signale l’abandon', async () => {
    jest
      .mocked(DocumentPicker.getDocumentAsync)
      .mockResolvedValueOnce({ canceled: true, assets: null });
    await expect(pickDocument()).resolves.toEqual({ status: 'canceled' });
  });
});
