import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { AccountTypeTabs, AuthShell } from './AuthShell';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../features/auth/AuthContext';
import { registerCompanySchema, registerSeekerSchema } from '../../features/auth/schemas';
import { toApiError } from '../../services/api-client';

export function RegisterPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get('tipe') === 'perusahaan' ? 'perusahaan' : 'pencari';
  const switchType = (t: 'pencari' | 'perusahaan') => {
    const p = new URLSearchParams(params);
    p.set('tipe', t);
    setParams(p, { replace: true });
  };
  return (
    <AuthShell
      title={type === 'pencari' ? 'Buat akun pencari kerja' : 'Daftarkan perusahaan Anda'}
      subtitle={<>Sudah punya akun? <Link to={`/masuk?tipe=${type}`} className="font-semibold text-pine-700 hover:underline">Masuk</Link></>}
      aside={type === 'pencari'
        ? { heading: 'Mulai langkah karier Anda dari sini', points: ['Gratis selamanya untuk pencari kerja', 'Lamar lowongan lokal dalam hitungan menit', 'Pantau setiap perubahan status lamaran'] }
        : { heading: 'Rekrut talenta lokal terbaik', points: ['Pasang lowongan tanpa batas', 'Lihat profil lengkap setiap pelamar', 'Perbarui status lamaran secara terstruktur'] }}
    >
      <AccountTypeTabs value={type} onChange={switchType} />
      <div className="mt-6">{type === 'pencari' ? <SeekerForm /> : <CompanyForm />}</div>
    </AuthShell>
  );
}

function ServerError({ message }: { message: string | null }) {
  return message ? <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{message}</div> : null;
}

function describe(err: unknown) {
  const e = toApiError(err);
  return e.status === 409 ? 'Email sudah terdaftar. Silakan masuk atau gunakan email lain.' : e.message;
}

function SeekerForm() {
  const { registerSeeker } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSeekerSchema>>({ resolver: zodResolver(registerSeekerSchema) });

  const onSubmit = handleSubmit(async ({ fullName, email, password }) => {
    setServerError(null);
    try {
      await registerSeeker({ fullName: fullName.trim(), email: email.trim(), password });
      toast.success('Akun berhasil dibuat', 'Lengkapi profil Anda agar mudah dilirik perusahaan.');
      navigate('/pencari/profil', { replace: true });
    } catch (err) {
      setServerError(describe(err));
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <ServerError message={serverError} />
      <Field label="Nama lengkap" error={errors.fullName?.message} required>{(a) => <Input {...a} autoComplete="name" {...register('fullName')} />}</Field>
      <Field label="Email" error={errors.email?.message} required>{(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}</Field>
      <PasswordFields register={register} errors={errors} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Buat akun</Button>
    </form>
  );
}

function CompanyForm() {
  const { registerCompany } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerCompanySchema>>({ resolver: zodResolver(registerCompanySchema) });

  const onSubmit = handleSubmit(async ({ confirmPassword: _c, industry, city, ...v }) => {
    setServerError(null);
    try {
      await registerCompany({ ...v, industry: industry || undefined, city: city || undefined });
      toast.success('Perusahaan terdaftar', 'Silakan lengkapi profil lalu pasang lowongan pertama Anda.');
      navigate('/perusahaan', { replace: true });
    } catch (err) {
      setServerError(describe(err));
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      <ServerError message={serverError} />
      <Field label="Nama perusahaan" error={errors.companyName?.message} required>{(a) => <Input {...a} autoComplete="organization" {...register('companyName')} />}</Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Industri" error={errors.industry?.message}>{(a) => <Input {...a} placeholder="mis. Perhotelan" {...register('industry')} />}</Field>
        <Field label="Kota" error={errors.city?.message}>{(a) => <Input {...a} placeholder="mis. Mataram" {...register('city')} />}</Field>
      </div>
      <Field label="Nama penanggung jawab" error={errors.fullName?.message} required>{(a) => <Input {...a} autoComplete="name" {...register('fullName')} />}</Field>
      <Field label="Email perusahaan" error={errors.email?.message} required>{(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}</Field>
      <PasswordFields register={register} errors={errors} />
      <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Daftarkan perusahaan</Button>
    </form>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function PasswordFields({ register, errors }: { register: any; errors: any }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Password" error={errors.password?.message} hint="Minimal 8 karakter" required>{(a) => <Input {...a} type="password" autoComplete="new-password" {...register('password')} />}</Field>
      <Field label="Ulangi password" error={errors.confirmPassword?.message} required>{(a) => <Input {...a} type="password" autoComplete="new-password" {...register('confirmPassword')} />}</Field>
    </div>
  );
}
