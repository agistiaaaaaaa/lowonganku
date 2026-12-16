import { api } from './api-client';
import type { Education, EducationLevel, Resume, SeekerProfile, Skill, SkillLevel } from '../types/api';

export interface ProfileInput {
  fullName?: string;
  phone?: string;
  city?: string;
  address?: string;
  birthDate?: string | null;
  summary?: string;
}
export interface EducationInput {
  institution: string;
  level: EducationLevel;
  major?: string | null;
  startYear: number;
  endYear?: number | null;
  gpa?: number | null;
}
export interface SkillInput { name: string; level?: SkillLevel }
export interface ResumeInput { title: string; fileUrl: string; isPrimary?: boolean }

export const seekerApi = {
  profile: () => api.get<SeekerProfile>('/api/v1/pencari/profil').then((r) => r.data),
  updateProfile: (input: ProfileInput) => api.put<SeekerProfile>('/api/v1/pencari/profil', input).then((r) => r.data),
  addEducation: (input: EducationInput) => api.post<Education>('/api/v1/pencari/pendidikan', input).then((r) => r.data),
  updateEducation: (id: string, input: EducationInput) => api.put<Education>(`/api/v1/pencari/pendidikan/${id}`, input).then((r) => r.data),
  removeEducation: (id: string) => api.delete(`/api/v1/pencari/pendidikan/${id}`).then(() => undefined),
  addSkill: (input: SkillInput) => api.post<Skill>('/api/v1/pencari/keahlian', input).then((r) => r.data),
  removeSkill: (id: string) => api.delete(`/api/v1/pencari/keahlian/${id}`).then(() => undefined),
  resumes: () => api.get<Resume[]>('/api/v1/pencari/resume').then((r) => r.data),
  addResume: (input: ResumeInput) => api.post<Resume>('/api/v1/pencari/resume', input).then((r) => r.data),
  removeResume: (id: string) => api.delete(`/api/v1/pencari/resume/${id}`).then(() => undefined),
  /** PERUSAHAAN: profil pelamar (Gateway memastikan pelamar melamar ke lowongan perusahaan ini). */
  byId: (id: string) => api.get<SeekerProfile>(`/api/v1/pencari/${id}`).then((r) => r.data),
};
