import type { AxiosInstance } from 'axios';

import { parseResponse } from '@/core/api';

import { paymentResponseSchema, type Payment } from '../schemas/paymentSchemas';

const segment = encodeURIComponent;

/** `GET /payments/{id}` : état d'un paiement du portefeuille. */
export async function fetchPayment(client: AxiosInstance, id: string): Promise<Payment> {
  const { data } = await client.get(`/payments/${segment(id)}`);
  return parseResponse(paymentResponseSchema, data).data;
}

/**
 * `POST /payments/{id}/confirm` : relit l'état auprès de l'opérateur, où se fait la validation.
 * Vrai si le paiement est réglé ; faux (HTTP 202) s'il attend encore.
 */
export async function confirmPayment(client: AxiosInstance, id: string): Promise<boolean> {
  const { status } = await client.post(`/payments/${segment(id)}/confirm`, {});
  return status !== 202;
}
