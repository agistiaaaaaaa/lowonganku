import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCompanyProfile, useUpdateCompany } from '../../features/company/queries';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Field, Input, Textarea } from '../../components/ui/Field';
import { Avatar } from '../../components/ui/Avatar';
import { PageLoader } from '../../components/ui/Loading';
import { ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { toApiError } from '../../services/api-client';
import type { EmployerProfile } from '../../types/api';
import { formatDate } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Nama perusahaan minimal 2 karakter').max(150),
  industry: z.string().trim().max(100),
  city: z.string().trim().max(100),
  address: z.string().trim().max(255),
  website: z.string().trim().max(255).refine((v) => !v || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/i.test(v), 'Alamat situs tidak valid'),
  description: z.string().trim().max(5000, 'Maksimal 5000 karakter'),
});
type Values = z.infer<typeof schema>;

export function CompanyProfilePage() {
  const q = useCompanyProfile();
  if (q.isLoading) return <PageLoader label="Memuat profil perusahaan…" />;
  if (q.error) return <><PageHeader title="Profil perusahaan" /><ErrorState error={q.error} onRetry={() => q.refetch()} /></>;
  return <ProfileForm data={q.data!} />;
}

function ProfileForm({ data }: { data: EmployerProfile }) {
  const c = data.company;
  const update = useUpdateCompany();
  const toast = useToast();
  const { register, handleSubmit, reset, watch, formState: { errors, isDirty } } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { name: c.name, industry: c.industry ?? '', city: c.city ?? '', address: c.address ?? '', website: c.website ?? '', description: c.description ?? '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await update.mutateAsync(v);
      toast.success('Profil perusahaan disimpan');
    } catch (err) {
      toast.error('Gagal menyimpan', toApiError(err).message);
    }
  });

  return (
    <>
      <PageHeader title="Profil perusahaan" description="Informasi ini tampil di setiap lowongan yang Anda pasang." />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
        <Card>
          <CardBody className="text-center">
            <Avatar name={c.name} size="xl" square className="mx-auto" />
            <p className="mt-4 font-display text-lg font-semibold">{c.name}</p>
            <p className="text-sm text-muted">{[c.industry, c.city].filter(Boolean).join(' · ') || 'Lengkapi informasi perusahaan'}</p>
            <dl className="mt-6 space-y-3 border-t border-line/70 pt-5 text-left text-sm">
              <div><dt className="text-xs text-muted">Penanggung jawab</dt><dd className="font-medium">{data.fullName}</dd></div>
              <div><dt className="text-xs text-muted">Email akun</dt><dd className="break-all font-medium">{data.email}</dd></div>
              <div><dt className="text-xs text-muted">Terdaftar sejak</dt><dd className="font-medium">{formatDate(c.createdAt)}</dd></div>
            </dl>
          </CardBody>
        </Card>
        <Card>
          <CardHeader title="Informasi perusahaan" />
          <CardBody>
            <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" noValidate>
              <Field label="Nama perusahaan" error={errors.name?.message} required className="sm:col-span-2">{(a) => <Input {...a} autoComplete="organization" {...register('name')} />}</Field>
              <Field label="Industri" error={errors.industry?.message}>{(a) => <Input {...a} placeholder="mis. Pariwisata" {...register('industry')} />}</Field>
              <Field label="Kota" error={errors.city?.message}>{(a) => <Input {...a} placeholder="mis. Mataram" {...register('city')} />}</Field>
              <Field label="Alamat" error={errors.address?.message} className="sm:col-span-2">{(a) => <Input {...a} autoComplete="street-address" {...register('address')} />}</Field>
              <Field label="Situs web" error={errors.website?.message} className="sm:col-span-2">{(a) => <Input {...a} placeholder="https://perusahaan.co.id" {...register('website')} />}</Field>
              <Field label="Deskripsi perusahaan" error={errors.description?.message} hint={`${watch('description')?.length ?? 0}/5000`} className="sm:col-span-2">
                {(a) => <Textarea {...a} rows={6} placeholder="Ceritakan tentang perusahaan, budaya kerja, dan apa yang membuatnya istimewa." {...register('description')} />}
              </Field>
              <div className="flex justify-end gap-2 sm:col-span-2">
                <Button variant="ghost" onClick={() => reset()} disabled={!isDirty || update.isPending}>Batalkan perubahan</Button>
                <Button type="submit" loading={update.isPending} disabled={!isDirty}>Simpan profil</Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
