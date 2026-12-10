import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationsApi, enrichApplications, type ApplyInput } from '../../services/applications-api';
import type { ApplicationQuery, ApplicationStatus } from '../../types/api';
import { APPLICATION_STATUSES } from '../../utils/format';

export const appKeys = {
  all: ['applications'] as const,
  list: (q: ApplicationQuery) => ['applications', 'list', q] as const,
  composite: (id: string) => ['applications', 'composite', id] as const,
  enrich: (ids: string[], who: string) => ['applications', 'enrich', who, ids] as const,
  forVacancy: (vacancyId: string) => ['applications', 'forVacancy', vacancyId] as const,
};

export const useApplications = (q: ApplicationQuery, enabled = true) =>
  useQuery({ queryKey: appKeys.list(q), queryFn: () => applicationsApi.list(q), placeholderData: keepPreviousData, enabled });

/** Total lamaran + rincian per status (memakai field `total` dari GET /lamaran?status=…&limit=1). */
export function useApplicationStats() {
  const all = useQuery({ queryKey: appKeys.list({ limit: 1 }), queryFn: () => applicationsApi.list({ limit: 1 }) });
  const byStatus = useQueries({
    queries: APPLICATION_STATUSES.map((status) => ({
      queryKey: appKeys.list({ status, limit: 1 }),
      queryFn: () => applicationsApi.list({ status, limit: 1 }),
    })),
  });
  const counts = Object.fromEntries(APPLICATION_STATUSES.map((s, i) => [s, byStatus[i].data?.total ?? 0])) as Record<ApplicationStatus, number>;
  return {
    total: all.data?.total ?? 0,
    counts,
    isLoading: all.isLoading || byStatus.some((q) => q.isLoading),
    error: all.error ?? byStatus.find((q) => q.error)?.error ?? null,
    refetch: () => { all.refetch(); byStatus.forEach((q) => q.refetch()); },
  };
}

/** Lamaran milik pencari untuk lowongan tertentu (untuk status "sudah melamar"). */
export const useMyApplicationFor = (vacancyId: string | undefined, enabled: boolean) =>
  useQuery({
    queryKey: appKeys.forVacancy(vacancyId ?? ''),
    queryFn: async () => (await applicationsApi.list({ vacancyId, limit: 1 })).items[0] ?? null,
    enabled: enabled && Boolean(vacancyId),
  });

export const useApplicationComposite = (id: string | undefined) =>
  useQuery({ queryKey: appKeys.composite(id ?? ''), queryFn: () => applicationsApi.composite(id!), enabled: Boolean(id) });

/** Satu request GraphQL untuk melengkapi judul lowongan / nama pelamar pada daftar lamaran. */
export const useEnrichedApplications = (ids: string[], include: { pencari?: boolean; lowongan?: boolean }) =>
  useQuery({
    queryKey: appKeys.enrich(ids, `${include.pencari ? 'p' : ''}${include.lowongan ? 'l' : ''}`),
    queryFn: () => enrichApplications(ids, include),
    enabled: ids.length > 0,
    retry: false,
  });

export function useApply() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (v: ApplyInput) => applicationsApi.apply(v), onSuccess: () => qc.invalidateQueries({ queryKey: appKeys.all }) });
}

export function useUpdateApplicationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: ApplicationStatus; note?: string }) => applicationsApi.updateStatus(id, status, note),
    onSuccess: () => qc.invalidateQueries({ queryKey: appKeys.all }),
  });
}
