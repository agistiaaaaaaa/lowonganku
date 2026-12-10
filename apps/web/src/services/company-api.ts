import { api } from './api-client';
import type { Company, EmployerProfile } from '../types/api';

export interface CompanyInput {
  name?: string;
  industry?: string;
  description?: string;
  city?: string;
  address?: string;
  website?: string;
}

export const companyApi = {
  profile: () => api.get<EmployerProfile>('/api/v1/perusahaan/profil').then((r) => r.data),
  update: (input: CompanyInput) => api.put<Company>('/api/v1/perusahaan/profil', input).then((r) => r.data),
};
