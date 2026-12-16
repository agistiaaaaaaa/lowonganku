import { z } from 'zod';

/** Validasi respons dari service lain. Jika bentuknya tidak sesuai kontrak, komposisi gagal dengan 502. */
export const SeekerSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  phone: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  summary: z.string().nullable().optional(),
  educations: z.array(z.object({ institution: z.string(), level: z.string(), major: z.string().nullable().optional() }).passthrough()).default([]),
  skills: z.array(z.object({ name: z.string(), level: z.string() }).passthrough()).default([]),
  resumes: z.array(z.object({ id: z.string(), title: z.string(), fileUrl: z.string() }).passthrough()).default([]),
});

export const VacancySchema = z.object({
  id: z.string(),
  title: z.string(),
  location: z.string(),
  employmentType: z.string(),
  status: z.string(),
  salaryMin: z.number().nullable(),
  salaryMax: z.number().nullable(),
  companyId: z.string(),
  deadline: z.string().nullable().optional(),
  deletedAt: z.string().nullable().optional(),
  company: z.object({ id: z.string(), name: z.string(), city: z.string().nullable().optional() }),
  category: z.object({ name: z.string() }).nullable().optional(),
});

export type Seeker = z.infer<typeof SeekerSchema>;
export type Vacancy = z.infer<typeof VacancySchema>;
