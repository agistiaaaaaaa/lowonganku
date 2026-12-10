import { api } from './api-client';
import type { AuthResponse, MeResponse } from '../types/api';

export interface LoginInput { email: string; password: string }
export interface RegisterSeekerInput { email: string; password: string; fullName: string }
export interface RegisterCompanyInput extends RegisterSeekerInput { companyName: string; industry?: string; city?: string }

/** Jenis akun menentukan ENDPOINT yang dipanggil; role yang dipakai aplikasi berasal dari respons server. */
export type AccountType = 'pencari' | 'perusahaan';

export const authApi = {
  login: (type: AccountType, input: LoginInput) => api.post<AuthResponse>(`/api/v1/${type}/login`, input).then((r) => r.data),
  registerSeeker: (input: RegisterSeekerInput) => api.post<AuthResponse>('/api/v1/pencari/register', input).then((r) => r.data),
  registerCompany: (input: RegisterCompanyInput) => api.post<AuthResponse>('/api/v1/perusahaan/register', input).then((r) => r.data),
  me: () => api.get<MeResponse>('/api/v1/auth/me').then((r) => r.data),
};
