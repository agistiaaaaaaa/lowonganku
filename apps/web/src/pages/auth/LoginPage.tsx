import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import type { z } from 'zod';
import { AccountTypeTabs, AuthShell } from './AuthShell';
import { Button } from '../../components/ui/Button';
import { Field, Input } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { homeFor, useAuth } from '../../features/auth/AuthContext';
import { loginSchema, safeNext } from '../../features/auth/schemas';
import { toApiError } from '../../services/api-client';

type Values = z.infer<typeof loginSchema>;

export function LoginPage() {
  const [params, setParams] = useSearchParams();
  const type = params.get('tipe') === 'perusahaan' ? 'perusahaan' : 'pencari';
  const { login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [show, setShow] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      const user = await login(type, { email: v.email.trim(), password: v.password });
      toast.success(`Selamat datang, ${user.name ?? user.email}`);
      const next = safeNext(params.get('next'));
      // Arahkan ke "next" hanya jika sesuai role; selain itu ke dashboard role tsb.
      const allowed = next && !(next.startsWith('/pencari') && user.role !== 'PENCARI') && !(next.startsWith('/perusahaan') && user.role !== 'PERUSAHAAN');
      navigate(allowed ? next! : homeFor(user.role), { replace: true });
    } catch (err) {
      const e = toApiError(err);
      setServerError(e.status === 401 ? `Email atau password salah untuk akun ${type === 'pencari' ? 'pencari kerja' : 'perusahaan'}.` : e.message);
    }
  });

  const switchType = (t: 'pencari' | 'perusahaan') => {
    const p = new URLSearchParams(params);
    p.set('tipe', t);
    setParams(p, { replace: true });
    setServerError(null);
  };

  return (
    <AuthShell
      title="Masuk ke akun Anda"
      subtitle={<>Belum punya akun? <Link to={`/daftar?tipe=${type}`} className="font-semibold text-pine-700 hover:underline">Daftar gratis</Link></>}
      aside={{ heading: 'Selamat datang kembali di LowonganKu', points: ['Pantau status lamaran secara real-time', 'Kelola lowongan dan pelamar dari satu tempat', 'Data Anda aman dan hanya untuk pihak yang berwenang'] }}
    >
      <AccountTypeTabs value={type} onChange={switchType} />
      <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
        {serverError && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">{serverError}</div>}
        <Field label="Email" error={errors.email?.message} required>
          {(a) => <Input {...a} type="email" autoComplete="email" placeholder="nama@email.com" {...register('email')} />}
        </Field>
        <Field label="Password" error={errors.password?.message} required>
          {(a) => (
            <div className="relative">
              <Input {...a} type={show ? 'text' : 'password'} autoComplete="current-password" className="pr-12" {...register('password')} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2.5 text-muted hover:text-ink" aria-label={show ? 'Sembunyikan password' : 'Tampilkan password'}>
                {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
              </button>
            </div>
          )}
        </Field>
        <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Masuk sebagai {type === 'pencari' ? 'pencari kerja' : 'perusahaan'}</Button>
      </form>
    </AuthShell>
  );
}
