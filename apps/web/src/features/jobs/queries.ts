import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { jobsApi, type VacancyInput } from '../../services/jobs-api';
import type { VacancyQuery } from '../../types/api';

export const jobKeys = {
  all: ['jobs'] as const,
  list: (q: VacancyQuery) => ['jobs', 'list', q] as const,
  detail: (id: string) => ['jobs', 'detail', id] as const,
  mine: ['jobs', 'mine'] as const,
  categories: ['categories'] as const,
};

export const useJobs = (q: VacancyQuery) =>
  useQuery({ queryKey: jobKeys.list(q), queryFn: () => jobsApi.list(q), placeholderData: keepPreviousData });

/** Lowongan terbaru untuk beranda; navbar memakai kueri yang sama untuk jumlah lowongan aktif. */
export const useLatestJobs = () => useJobs({ page: 1, limit: 3 });

export const useJob = (id: string | undefined) =>
  useQuery({ queryKey: jobKeys.detail(id ?? ''), queryFn: () => jobsApi.detail(id!), enabled: Boolean(id) });

export const useCategories = () =>
  useQuery({ queryKey: jobKeys.categories, queryFn: jobsApi.categories, staleTime: 10 * 60_000 });

export const useMyJobs = () => useQuery({ queryKey: jobKeys.mine, queryFn: jobsApi.mine });

export function useSaveJob(id?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: VacancyInput) => (id ? jobsApi.update(id, input) : jobsApi.create(input)),
    onSuccess: () => qc.invalidateQueries({ queryKey: jobKeys.all }),
  });
}

export function useUpdateJobStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'OPEN' | 'CLOSED' | 'DRAFT' }) => jobsApi.update(id, { status }),
    onSuccess: () => qc.invalidateQueries({ queryKey: jobKeys.all }),
  });
}

export function useDeleteJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jobsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: jobKeys.all }),
  });
}
