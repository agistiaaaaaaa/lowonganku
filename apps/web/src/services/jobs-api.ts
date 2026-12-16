import { api } from './api-client';
import type { Category, EmploymentType, RequirementType, Vacancy, VacancyQuery, VacancyStatus, VacancyV2List } from '../types/api';

export interface VacancyInput {
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  /** null = kosongkan nilai yang tersimpan. */
  categoryId?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  status?: VacancyStatus;
  deadline?: string | null;
  requirements?: { type?: RequirementType; description: string }[];
}

/** Buang field kosong. null dipertahankan karena berarti "hapus nilainya" saat update. */
function clean<T extends object>(q: T): Partial<T> {
  return Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== '')) as Partial<T>;
}

export const jobsApi = {
  /** Kontrak v2: envelope paginasi {data, meta}. */
  list: (q: VacancyQuery) => api.get<VacancyV2List>('/api/v2/lowongan', { params: clean(q) }).then((r) => r.data),
  detail: (id: string) => api.get<Vacancy>(`/api/v1/lowongan/${id}`).then((r) => r.data),
  categories: () => api.get<Category[]>('/api/v1/kategori').then((r) => r.data),
  mine: () => api.get<Vacancy[]>('/api/v1/lowongan/saya').then((r) => r.data),
  create: (input: VacancyInput) => api.post<Vacancy>('/api/v1/lowongan', clean(input)).then((r) => r.data),
  update: (id: string, input: Partial<VacancyInput>) => api.put<Vacancy>(`/api/v1/lowongan/${id}`, clean(input)).then((r) => r.data),
  remove: (id: string) => api.delete(`/api/v1/lowongan/${id}`).then(() => undefined),
};
