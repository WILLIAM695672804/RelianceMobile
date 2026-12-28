import { feeOf } from './walletSchemas';

it('annonce les frais comme le serveur : arrondis, et jamais supérieurs au montant', () => {
  expect(feeOf(1010, { rate: 0.05, fixed: 0 })).toBe(51);
  expect(feeOf(5000, { rate: 0.02, fixed: 100 })).toBe(200);
  expect(feeOf(100, { rate: 0, fixed: 500 })).toBe(100);
  expect(feeOf(5000)).toBe(0);
});
