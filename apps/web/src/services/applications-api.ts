import { api, graphql } from './api-client';
import type { Application, ApplicationComposite, ApplicationList, ApplicationQuery, ApplicationStatus } from '../types/api';

export interface ApplyInput { vacancyId: string; resumeId?: string; coverLetter?: string }

export const applicationsApi = {
  /** seekerId TIDAK dikirim: backend mengambilnya dari JWT. */
  apply: (input: ApplyInput) => api.post<Application>('/api/v1/lamaran', input).then((r) => r.data),
  list: (q: ApplicationQuery = {}) => api.get<ApplicationList>('/api/v1/lamaran', { params: q }).then((r) => r.data),
  detail: (id: string) => api.get<Application>(`/api/v1/lamaran/${id}`).then((r) => r.data),
  /** Endpoint komposisi REST (lamaran + pencari + lowongan). */
  composite: (id: string) => api.get<ApplicationComposite>(`/api/v1/lamaran/${id}/lengkap`).then((r) => r.data),
  updateStatus: (id: string, status: ApplicationStatus, note?: string) =>
    api.patch<Application>(`/api/v1/lamaran/${id}/status`, { status, ...(note ? { note } : {}) }).then((r) => r.data),
};

// ---------------------------------------------------------------------------------------------
// GraphQL: memperkaya daftar lamaran dalam SATU request.
// GET /api/v1/lamaran hanya memuat ID (vacancyId, seekerId). Daripada N panggilan REST,
// frontend mengirim satu query GraphQL berisi alias lamaranLengkap per item.
// ---------------------------------------------------------------------------------------------
export interface ApplicationSummary {
  id: string;
  lowongan: { id: string; title: string; location: string; perusahaan: { name: string } } | null;
  pencari: { id: string; fullName: string; email: string; city: string | null } | null;
}

export async function enrichApplications(ids: string[], include: { pencari?: boolean; lowongan?: boolean }): Promise<Record<string, ApplicationSummary>> {
  if (ids.length === 0) return {};
  const fields = [
    'id',
    include.lowongan ? 'lowongan { id title location perusahaan { name } }' : '',
    include.pencari ? 'pencari { id fullName email city }' : '',
  ].join(' ');
  const vars = ids.map((_, i) => `$id${i}: ID!`).join(', ');
  const body = ids.map((_, i) => `a${i}: lamaranLengkap(id: $id${i}) { ${fields} }`).join('\n');
  const variables = Object.fromEntries(ids.map((id, i) => [`id${i}`, id]));
  const { data } = await graphql<Record<string, ApplicationSummary | null>>(`query EnrichApplications(${vars}) {\n${body}\n}`, variables);
  const out: Record<string, ApplicationSummary> = {};
  ids.forEach((id, i) => {
    const row = data?.[`a${i}`];
    if (row) out[id] = { id, lowongan: row.lowongan ?? null, pencari: row.pencari ?? null };
  });
  return out;
}
