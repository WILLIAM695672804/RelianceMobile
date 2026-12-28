import { renderHook } from '@testing-library/react-native';

import { isPaymentLockEnabled, setPaymentLock, usePaymentGuard } from './paymentLock';

const mockAuth = {
  SecurityLevel: { NONE: 0, SECRET: 1 },
  getEnrolledLevelAsync: jest.fn(async () => 3),
  authenticateAsync: jest.fn(async (): Promise<{ success: boolean }> => ({ success: true })),
};
let mockModule: object | null = {};
jest.mock('expo', () => ({ requireOptionalNativeModule: () => mockModule }));
jest.mock('expo-local-authentication', () => mockAuth);
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const confirm = async () => (await renderHook(() => usePaymentGuard())).result.current();

describe('verrou des paiements', () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockModule = {};
    mockAuth.getEnrolledLevelAsync.mockResolvedValue(3);
    mockAuth.authenticateAsync.mockResolvedValue({ success: true });
    await setPaymentLock(false, 'p', 'c');
    mockAuth.authenticateAsync.mockClear();
  });

  it('est désactivé par défaut : aucun contrôle avant un paiement', async () => {
    await confirm();
    expect(mockAuth.authenticateAsync).not.toHaveBeenCalled();
  });

  it('activé, il exige la confirmation et bloque le paiement si elle échoue', async () => {
    await setPaymentLock(true, 'p', 'c');
    await expect(confirm()).resolves.toBeUndefined();

    mockAuth.authenticateAsync.mockResolvedValue({ success: false });
    await expect(confirm()).rejects.toMatchObject({ kind: 'paymentNotConfirmed' });
  });

  it('ne s’active ni ne se désactive sans l’accord du propriétaire', async () => {
    mockAuth.authenticateAsync.mockResolvedValue({ success: false });
    await setPaymentLock(true, 'p', 'c');
    expect(isPaymentLockEnabled()).toBe(false);

    mockAuth.authenticateAsync.mockResolvedValue({ success: true });
    await setPaymentLock(true, 'p', 'c');
    mockAuth.authenticateAsync.mockResolvedValue({ success: false });
    await setPaymentLock(false, 'p', 'c');
    expect(isPaymentLockEnabled()).toBe(true);
  });

  it('refuse l’activation sur un téléphone sans verrouillage', async () => {
    mockAuth.getEnrolledLevelAsync.mockResolvedValue(0);
    await expect(setPaymentLock(true, 'p', 'c')).resolves.toBe('unavailable');
    expect(isPaymentLockEnabled()).toBe(false);
  });

  it('reste sans effet sur une version dépourvue du module natif', async () => {
    await setPaymentLock(true, 'p', 'c');
    mockModule = null;
    await expect(confirm()).resolves.toBeUndefined();
    expect(mockAuth.authenticateAsync).toHaveBeenCalledTimes(1);
  });
});
