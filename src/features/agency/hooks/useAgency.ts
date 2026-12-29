import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@/core/api';

import {
  answerInvitation,
  cancelInvitation,
  createAgency,
  fetchAgency,
  fetchAgencyMembers,
  fetchMyAgency,
  fetchReceivedInvitations,
  fetchSentInvitations,
  inviteTechnician,
  leaveAgency,
  removeAgencyMember,
  updateAgency,
} from '../api/agencyApi';
import type { AgencyPayload, InvitationTarget } from '../schemas/agencySchemas';
import { agencyKeys } from './agencyKeys';

export function useMyAgency() {
  const api = useApiClient();
  return useQuery({ queryKey: agencyKeys.mine(), queryFn: () => fetchMyAgency(api) });
}

export function useAgency(agencyId: string) {
  const api = useApiClient();
  return useQuery({
    queryKey: agencyKeys.detail(agencyId),
    queryFn: () => fetchAgency(api, agencyId),
  });
}

export function useAgencyMembers(agencyId: string) {
  const api = useApiClient();
  return useQuery({
    queryKey: agencyKeys.members(agencyId),
    queryFn: () => fetchAgencyMembers(api, agencyId),
  });
}

/** Toute écriture recharge l'agence et son équipe. */
function useAgencyInvalidation() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: agencyKeys.all });
}

export function useCreateAgency() {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({
    mutationFn: (payload: AgencyPayload) => createAgency(api, payload),
    onSuccess: invalidate,
  });
}

export function useUpdateAgency(agencyId: string) {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({
    mutationFn: (payload: AgencyPayload) => updateAgency(api, agencyId, payload),
    onSuccess: invalidate,
  });
}

export function useSentInvitations(agencyId: string) {
  const api = useApiClient();
  return useQuery({
    queryKey: agencyKeys.sentInvitations(agencyId),
    queryFn: () => fetchSentInvitations(api, agencyId),
  });
}

export function useInviteTechnician(agencyId: string) {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({
    mutationFn: (target: InvitationTarget) => inviteTechnician(api, agencyId, target),
    onSuccess: invalidate,
  });
}

export function useCancelInvitation(agencyId: string) {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({
    mutationFn: (invitationId: string) => cancelInvitation(api, agencyId, invitationId),
    onSettled: invalidate,
  });
}

export function useReceivedInvitations() {
  const api = useApiClient();
  return useQuery({
    queryKey: agencyKeys.receivedInvitations(),
    queryFn: () => fetchReceivedInvitations(api),
  });
}

/** Un refus du serveur signale souvent une invitation déjà annulée : la liste est relue. */
export function useAnswerInvitation() {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({
    mutationFn: ({ id, answer }: { id: string; answer: 'accept' | 'decline' }) =>
      answerInvitation(api, id, answer),
    onSettled: invalidate,
  });
}

export function useLeaveAgency() {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({ mutationFn: () => leaveAgency(api), onSettled: invalidate });
}

export function useRemoveAgencyMember(agencyId: string) {
  const api = useApiClient();
  const invalidate = useAgencyInvalidation();
  return useMutation({
    mutationFn: (userId: string) => removeAgencyMember(api, agencyId, userId),
    onSuccess: invalidate,
  });
}
