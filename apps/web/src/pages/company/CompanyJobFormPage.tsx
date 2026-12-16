import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useParams } from 'react-router';
import { Info, Plus, Trash2 } from 'lucide-react';
import { useCategories, useJob, useSaveJob } from '../../features/jobs/queries';
import { useAuth } from '../../features/auth/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Field';
import { PageLoader } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { toApiError } from '../../services/api-client';
import type { EmploymentType, RequirementType, Vacancy } from '../../types/api';
import { EMPLOYMENT_LABEL, REQUIREMENT_LABEL, VACANCY_STATUS_LABEL, todayYmd } from '../../utils/format';

const money = z.preprocess((v) => (v === '' || v === undefined || v === null ? undefined : Number(v)),
  z.number({ invalid_type_error: 'Harus berupa angka' }).int('Harus bilangan bulat').min(0, 'Tidak boleh negatif').optional());

/** Aturan mengikuti CreateLowonganDto di Gateway. */
const schema = z.object({
  title: z.string().trim().min(3, 'Judul minimal 3 karakter').max(150),
  description: z.string().trim().min(10, 'Deskripsi minimal 10 karakter').max(10000),
  location: z.string().trim().min(2, 'Lokasi wajib diisi').max(150),
  employmentType: z.enum(['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE']),
  categoryId: z.string(),
  salaryMin: money,
  salaryMax: money,
  status: z.enum(['DRAFT', 'OPEN', 'CLOSED']),
  deadline: z.string(),
  requirements: z.array(z.object({
    type: z.enum(['SKILL', 'EDUCATION', 'EXPERIENCE', 'OTHER']),
    description: z.string().trim().min(2, 'Minimal 2 karakter').max(500),
  })).max(30, 'Maksimal 30 persyaratan'),
}).refine((v) => v.salaryMin === undefined || v.salaryMax === undefined || v.salaryMin <= v.salaryMax, { path: ['salaryMax'], message: 'Gaji maksimum harus ≥ gaji minimum' });

type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

export function CompanyJobFormPage() {
  const { id } = useParams();
  const job = useJob(id);
  const { user } = useAuth();
  if (!id) return <JobForm />;
  if (job.isLoading) return <PageLoader label="Memuat lowongan…" />;
  if (job.error) {
    const e = toApiError(job.error);
    return <><PageHeader title="Edit lowongan" back={{ to: '/perusahaan/lowongan', label: 'Kembali' }} />
      {e.status === 404 ? <EmptyState title="Lowongan tidak ditemukan" description="Lowongan ini mungkin sudah dihapus." /> : <ErrorState error={job.error} onRetry={() => job.refetch()} />}</>;
  }
  if (job.data!.companyId !== user?.companyId) {
    return <><PageHeader title="Edit lowongan" back={{ to: '/perusahaan/lowongan', label: 'Kembali' }} /><EmptyState title="Bukan lowongan Anda" description="Anda hanya dapat mengedit lowongan milik perusahaan Anda." /></>;
  }
  return <JobForm job={job.data} />;
}

function JobForm({ job }: { job?: Vacancy }) {
  const categories = useCategories();
  // Kategori tersimpan harus ada sebagai opsi sejak render pertama; jika daftar baru tiba belakangan,
  // <select> sudah terlanjur menampilkan "Pilih kategori".
  const categoryOptions = categories.data ?? (job?.category ? [job.category] : []);
  const save = useSaveJob(job?.id);
  const toast = useToast();
  const navigate = useNavigate();
  const { register, control, handleSubmit, formState: { errors } } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: job ? {
      title: job.title, description: job.description, location: job.location, employmentType: job.employmentType,
      categoryId: job.categoryId ?? '', salaryMin: job.salaryMin ?? '', salaryMax: job.salaryMax ?? '', status: job.status,
      deadline: job.deadline ? job.deadline.slice(0, 10) : '',
      requirements: job.requirements.map((r) => ({ type: r.type, description: r.description })),
    } : {
      title: '', description: '', location: '', employmentType: 'FULL_TIME', categoryId: '', salaryMin: '', salaryMax: '', status: 'OPEN', deadline: '',
      requirements: [{ type: 'SKILL', description: '' }],
    },
  });
  const reqs = useFieldArray({ control, name: 'requirements' });

  const onSubmit = handleSubmit(async (v) => {
    try {
      const saved = await save.mutateAsync({
        ...v,
        categoryId: v.categoryId || null,
        deadline: v.deadline || null,
        salaryMin: v.salaryMin ?? null,
        salaryMax: v.salaryMax ?? null,
      });
      toast.success(job ? 'Lowongan diperbarui' : 'Lowongan dipasang', saved.status === 'OPEN' ? 'Lowongan sudah tampil untuk pencari kerja.' : `Status: ${VACANCY_STATUS_LABEL[saved.status]}.`);
      navigate('/perusahaan/lowongan');
    } catch (err) {
      toast.error('Gagal menyimpan lowongan', toApiError(err).message);
    }
  });

  const types = Object.keys(EMPLOYMENT_LABEL) as EmploymentType[];
  const reqTypes = Object.keys(REQUIREMENT_LABEL) as RequirementType[];

  return (
    <>
      <PageHeader title={job ? 'Edit lowongan' : 'Pasang lowongan baru'} description={job ? job.title : 'Isi detail lowongan dengan jelas agar menarik pelamar yang tepat.'} back={{ to: '/perusahaan/lowongan', label: 'Kembali ke daftar lowongan' }} />
      <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Informasi utama" />
            <CardBody className="grid gap-5 sm:grid-cols-2">
              <Field label="Judul posisi" error={errors.title?.message} required className="sm:col-span-2">{(a) => <Input {...a} placeholder="mis. Staf Front Office" {...register('title')} />}</Field>
              <Field label="Lokasi kerja" error={errors.location?.message} required>{(a) => <Input {...a} placeholder="mis. Mataram" {...register('location')} />}</Field>
              <Field label="Tipe pekerjaan" error={errors.employmentType?.message} required>{(a) => <Select {...a} {...register('employmentType')}>{types.map((t) => <option key={t} value={t}>{EMPLOYMENT_LABEL[t]}</option>)}</Select>}</Field>
              <Field label="Kategori" error={errors.categoryId?.message} className="sm:col-span-2">{(a) => (
                <Select {...a} disabled={categories.isLoading} {...register('categoryId')}>
                  <option value="">{categories.isLoading ? 'Memuat kategori…' : 'Pilih kategori'}</option>
                  {categoryOptions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              )}</Field>
              <Field label="Deskripsi pekerjaan" error={errors.description?.message} required className="sm:col-span-2">
                {(a) => <Textarea {...a} rows={8} placeholder="Tanggung jawab, jam kerja, fasilitas, dan informasi penting lainnya." {...register('description')} />}
              </Field>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Persyaratan" description="Akan menggantikan seluruh persyaratan sebelumnya saat disimpan."
              action={<Button size="sm" variant="secondary" onClick={() => reqs.append({ type: 'SKILL', description: '' })} disabled={reqs.fields.length >= 30} icon={<Plus className="size-4" aria-hidden />}>Tambah</Button>} />
            <CardBody className="space-y-3">
              {reqs.fields.length === 0 && <p className="text-sm text-muted">Belum ada persyaratan. Tambahkan jika diperlukan.</p>}
              {reqs.fields.map((f, i) => (
                <div key={f.id} className="grid gap-3 rounded-2xl border border-line/80 p-3 sm:grid-cols-[160px_1fr_auto] sm:items-start">
                  <Field label={`Jenis #${i + 1}`}>{(a) => <Select {...a} {...register(`requirements.${i}.type`)}>{reqTypes.map((t) => <option key={t} value={t}>{REQUIREMENT_LABEL[t]}</option>)}</Select>}</Field>
                  <Field label="Keterangan" error={errors.requirements?.[i]?.description?.message}>{(a) => <Input {...a} placeholder="mis. Menguasai Microsoft Office" {...register(`requirements.${i}.description`)} />}</Field>
                  <button type="button" onClick={() => reqs.remove(i)} className="justify-self-end rounded-full p-2.5 text-muted hover:bg-rose-50 hover:text-rose-600 sm:mt-[26px]" aria-label={`Hapus persyaratan ${i + 1}`}>
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <Card>
            <CardHeader title="Publikasi" />
            <CardBody className="space-y-5">
              <Field label="Status" error={errors.status?.message} hint="Hanya lowongan berstatus Dibuka yang tampil untuk publik.">{(a) => (
                <Select {...a} {...register('status')}>{(['OPEN', 'DRAFT', 'CLOSED'] as const).map((s) => <option key={s} value={s}>{VACANCY_STATUS_LABEL[s]}</option>)}</Select>
              )}</Field>
              <Field label="Batas lamaran" error={errors.deadline?.message}>{(a) => <Input {...a} type="date" min={todayYmd()} {...register('deadline')} />}</Field>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Gaji (Rupiah / bulan)" description="Opsional, tetapi lowongan bergaji lebih diminati." />
            <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Field label="Minimum" error={errors.salaryMin?.message}>{(a) => <Input {...a} type="number" inputMode="numeric" min={0} step={50000} placeholder="3000000" {...register('salaryMin')} />}</Field>
              <Field label="Maksimum" error={errors.salaryMax?.message}>{(a) => <Input {...a} type="number" inputMode="numeric" min={0} step={50000} placeholder="5000000" {...register('salaryMax')} />}</Field>
            </CardBody>
          </Card>
          {job && (
            <p className="flex gap-2 rounded-2xl bg-sand-100 p-4 text-xs leading-relaxed text-pine-900">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
              Kategori, gaji, dan batas lamaran yang sudah diisi tidak dapat dikosongkan kembali melalui API saat ini; ganti dengan nilai baru bila perlu.
            </p>
          )}
          <div className="flex gap-2">
            <ButtonLink to="/perusahaan/lowongan" variant="outline" className="flex-1">Batal</ButtonLink>
            <Button type="submit" className="flex-1" loading={save.isPending}>{job ? 'Simpan' : 'Pasang'}</Button>
          </div>
        </div>
      </form>
    </>
  );
}
