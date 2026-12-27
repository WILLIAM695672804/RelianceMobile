import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiClient } from '@/core/api';

import {
  cancelRequest,
  createRequest,
  fetchRequest,
  fetchRequests,
  type UploadOptions,
} from '../api/requestsApi';
import type { CreateRequestPayload } from '../schemas/requestSchemas';
import { requestsKeys } from './requestsKeys';

/** Demandes du client connecté. */
export function useRequests() {
  const api = useApiClient();
  return useQuery({ queryKey: requestsKeys.list(), queryFn: () => fetchRequests(api) });
}

/** Une demande du client connecté. */
export function useRequest(id: string) {
  const api = useApiClient();
  return useQuery({ queryKey: requestsKeys.detail(id), queryFn: () => fetchRequest(api, id) });
}

/** Annulation d'une demande par le client. */
export function useCancelRequest() {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, reason }: { requestId: string; reason: string }) =>
      cancelRequest(api, requestId, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requestsKeys.all }),
  });
}

/** Création d'une demande, suivie du rechargement des demandes. */
export function useCreateRequest() {
  const api = useApiClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ payload, ...options }: { payload: CreateRequestPayload } & UploadOptions) =>
      createRequest(api, payload, options),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requestsKeys.all }),
  });
}
