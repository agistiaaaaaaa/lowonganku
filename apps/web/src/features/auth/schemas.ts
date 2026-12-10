import { z } from 'zod';

/** Aturan mengikuti DTO Gateway (apps/api-gateway/src/rest/dto.ts). */
const email = z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid');
const password = z.string().min(8, 'Password minimal 8 karakter').max(72, 'Password maksimal 72 karakter');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password wajib diisi').max(72, 'Password maksimal 72 karakter'),
});

const withConfirm = <T extends z.ZodRawShape>(shape: T) =>
  z.object({ ...shape, password, confirmPassword: z.string() })
    .refine((v) => v.password === v.confirmPassword, { path: ['confirmPassword'], message: 'Konfirmasi password tidak sama' });

export const registerSeekerSchema = withConfirm({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(150),
  email,
});

export const registerCompanySchema = withConfirm({
  companyName: z.string().trim().min(2, 'Nama perusahaan minimal 2 karakter').max(150),
  industry: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  fullName: z.string().trim().min(2, 'Nama penanggung jawab minimal 2 karakter').max(150),
  email,
});

/** Hanya izinkan redirect ke path internal (mencegah open redirect, mis. //evil.com). */
export function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return null;
  return next;
}
