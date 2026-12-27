/** Clés de cache de la feature `missions`. */
export const missionsKeys = {
  all: ['missions'] as const,
  list: (status?: string) => [...missionsKeys.all, 'list', status ?? null] as const,
  detail: (jobId: string) => [...missionsKeys.all, 'detail', jobId] as const,
  tracking: (jobId: string) => [...missionsKeys.all, 'tracking', jobId] as const,
  route: (jobId: string) => [...missionsKeys.all, 'route', jobId] as const,
  clientMission: (requestId?: string) =>
    [...missionsKeys.all, 'client-mission', requestId ?? null] as const,
  positions: () => [...missionsKeys.all, 'technician-position'] as const,
  technicianPosition: (requestId?: string) =>
    [...missionsKeys.positions(), requestId ?? null] as const,
};
