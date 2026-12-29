import type { AxiosInstance } from 'axios';

import { parseResponse } from '@/core/api';

import {
  agencyResponseSchema,
  membersResponseSchema,
  messageResponseSchema,
  myAgencyResponseSchema,
  receivedInvitationsResponseSchema,
  sentInvitationsResponseSchema,
  writtenAgencyResponseSchema,
  type Agency,
  type AgencyMembership,
  type AgencyPayload,
  type InvitationTarget,
  type ReceivedInvitation,
  type SentInvitation,
} from '../schemas/agencySchemas';

const segment = encodeURIComponent;
const message = (data: unknown): string => parseResponse(messageResponseSchema, data).message;

/** Corps d'écriture : les champs vides ne sont pas transmis. */
const toBody = (payload: AgencyPayload): Record<string, unknown> => {
  const body: Record<string, unknown> = { name: payload.name };
  if (payload.description) body.description = payload.description;
  if (payload.address) body.address = payload.address;
  if (payload.phone) body.phone = payload.phone;
  if (payload.email) body.email = payload.email;
  return body;
};

/** `GET /my-agency` : agence de l'utilisateur, ou `null`. */
export async function fetchMyAgency(client: AxiosInstance): Promise<Agency | null> {
  const { data } = await client.get('/my-agency');
  return parseResponse(myAgencyResponseSchema, data).data;
}

/** `GET /agencies/{id}`. */
export async function fetchAgency(client: AxiosInstance, agencyId: string): Promise<Agency> {
  const { data } = await client.get(`/agencies/${segment(agencyId)}`);
  return parseResponse(agencyResponseSchema, data).data;
}

/** `POST /agencies` : le créateur devient administrateur. */
export async function createAgency(client: AxiosInstance, payload: AgencyPayload): Promise<Agency> {
  const { data } = await client.post('/agencies', toBody(payload));
  return parseResponse(writtenAgencyResponseSchema, data).data;
}

/** `PUT /agencies/{id}`. */
export async function updateAgency(
  client: AxiosInstance,
  agencyId: string,
  payload: AgencyPayload,
): Promise<Agency> {
  const { data } = await client.put(`/agencies/${segment(agencyId)}`, toBody(payload));
  return parseResponse(writtenAgencyResponseSchema, data).data;
}

/** `GET /agencies/{id}/members` : adhésions avec leur rôle. */
export async function fetchAgencyMembers(
  client: AxiosInstance,
  agencyId: string,
): Promise<AgencyMembership[]> {
  const { data } = await client.get(`/agencies/${segment(agencyId)}/members`);
  return parseResponse(membersResponseSchema, data).data;
}

/** `POST /agencies/{id}/invitations` : l'adhésion attend l'accord du technicien. */
export async function inviteTechnician(
  client: AxiosInstance,
  agencyId: string,
  target: InvitationTarget,
): Promise<string> {
  const body = 'userId' in target ? { user_id: target.userId } : { contact: target.contact };
  const { data } = await client.post(`/agencies/${segment(agencyId)}/invitations`, body);
  return message(data);
}

/** `GET /agencies/{id}/invitations` : en attente, refusées et expirées. */
export async function fetchSentInvitations(
  client: AxiosInstance,
  agencyId: string,
): Promise<SentInvitation[]> {
  const { data } = await client.get(`/agencies/${segment(agencyId)}/invitations`);
  return parseResponse(sentInvitationsResponseSchema, data).data;
}

/** `DELETE /agencies/{id}/invitations/{invitationId}`. */
export async function cancelInvitation(
  client: AxiosInstance,
  agencyId: string,
  invitationId: string,
): Promise<string> {
  const { data } = await client.delete(
    `/agencies/${segment(agencyId)}/invitations/${segment(invitationId)}`,
  );
  return message(data);
}

/** `GET /agency-invitations` : invitations en attente du technicien connecté. */
export async function fetchReceivedInvitations(
  client: AxiosInstance,
): Promise<ReceivedInvitation[]> {
  const { data } = await client.get('/agency-invitations');
  return parseResponse(receivedInvitationsResponseSchema, data).data;
}

/** `POST /agency-invitations/{id}/accept` ou `/decline`. */
export async function answerInvitation(
  client: AxiosInstance,
  invitationId: string,
  answer: 'accept' | 'decline',
): Promise<string> {
  const { data } = await client.post(`/agency-invitations/${segment(invitationId)}/${answer}`);
  return message(data);
}

/** `POST /my-agency/leave` : départ du technicien. */
export async function leaveAgency(client: AxiosInstance): Promise<string> {
  const { data } = await client.post('/my-agency/leave');
  return message(data);
}

/** `DELETE /agencies/{id}/members/{userId}`. */
export async function removeAgencyMember(
  client: AxiosInstance,
  agencyId: string,
  userId: string,
): Promise<string> {
  const { data } = await client.delete(`/agencies/${segment(agencyId)}/members/${segment(userId)}`);
  return message(data);
}
