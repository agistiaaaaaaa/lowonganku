import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ExternalLink, FileText, GraduationCap, Pencil, Plus, Star, Trash2, Upload, X } from 'lucide-react';
import {
  useAddResume, useAddSkill, useRemoveEducation, useRemoveResume, useRemoveSkill, useSaveEducation, useSeekerProfile, useUpdateProfile, useUploadResume,
} from '../../features/seeker/queries';
import { ResumeLink } from '../../features/seeker/ResumeLink';
import { MAX_RESUME_BYTES } from '../../services/seeker-api';
import { cn } from '../../components/ui/cn';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Field, Input, Select, Textarea } from '../../components/ui/Field';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Avatar } from '../../components/ui/Avatar';
import { PageLoader } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { toApiError } from '../../services/api-client';
import type { Education, SeekerProfile, SkillLevel } from '../../types/api';
import { EDUCATION_LEVELS, SKILL_LEVEL_LABEL, formatBytes, formatDate } from '../../utils/format';

/** string kosong -> undefined; selain itu angka. Untuk input number opsional. */
const optionalNumber = (schema: z.ZodNumber) => z.preprocess((v) => (v === '' || v === null || v === undefined ? undefined : Number(v)), schema.optional());

export function SeekerProfilePage() {
  const profile = useSeekerProfile();

  useEffect(() => {
    if (profile.data && window.location.hash) document.querySelector(window.location.hash)?.scrollIntoView({ behavior: 'smooth' });
  }, [profile.data]);

  if (profile.isLoading) return <PageLoader label="Memuat profil…" />;
  if (profile.error) return <><PageHeader title="Profil saya" /><ErrorState error={profile.error} onRetry={() => profile.refetch()} /></>;
  const p = profile.data!;

  return (
    <>
      <PageHeader title="Profil saya" description="Profil ini dilihat perusahaan saat Anda melamar. Pastikan selalu terbaru." />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
        <Card className="lg:sticky lg:top-24">
          <CardBody className="text-center">
            <Avatar name={p.fullName} size="xl" className="mx-auto" />
            <p className="mt-4 font-display text-lg font-semibold">{p.fullName}</p>
            <p className="text-sm text-muted wrap-anywhere">{p.email}</p>
            {p.city && <p className="mt-1 text-sm text-muted">{p.city}</p>}
            <nav aria-label="Bagian profil" className="mt-6 space-y-1 text-left text-sm">
              {[['#pribadi', 'Informasi pribadi'], ['#pendidikan', 'Pendidikan'], ['#keahlian', 'Keahlian'], ['#cv', 'CV / resume']].map(([href, label]) => (
                <a key={href} href={href} className="block rounded-xl px-3 py-2 text-muted transition hover:bg-pine-50 hover:text-pine-900">{label}</a>
              ))}
            </nav>
            <p className="mt-6 text-xs text-muted">Diperbarui {formatDate(p.updatedAt)}</p>
          </CardBody>
        </Card>
        <div className="space-y-6">
          <PersonalSection profile={p} />
          <EducationSection items={p.educations} />
          <SkillSection items={p.skills} />
          <ResumeSection items={p.resumes} />
        </div>
      </div>
    </>
  );
}

// -------------------------------------------------------------------------------------------
const personalSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter').max(150),
  phone: z.string().trim().max(30, 'Maksimal 30 karakter').regex(/^[0-9+\-\s()]*$/, 'Hanya angka, spasi, +, -, ( )'),
  city: z.string().trim().max(100),
  address: z.string().trim().max(255),
  birthDate: z.string().refine((v) => !v || !Number.isNaN(Date.parse(v)), 'Tanggal tidak valid'),
  summary: z.string().trim().max(2000, 'Maksimal 2000 karakter'),
});
type PersonalValues = z.infer<typeof personalSchema>;

function PersonalSection({ profile }: { profile: SeekerProfile }) {
  const update = useUpdateProfile();
  const toast = useToast();
  const { register, handleSubmit, formState: { errors, isDirty }, reset, watch } = useForm<PersonalValues>({
    resolver: zodResolver(personalSchema),
    values: {
      fullName: profile.fullName, phone: profile.phone ?? '', city: profile.city ?? '', address: profile.address ?? '',
      birthDate: profile.birthDate ? profile.birthDate.slice(0, 10) : '', summary: profile.summary ?? '',
    },
  });

  const onSubmit = handleSubmit(async ({ birthDate, ...rest }) => {
    try {
      await update.mutateAsync({ ...rest, birthDate: birthDate || null });
      toast.success('Profil disimpan');
    } catch (err) {
      toast.error('Gagal menyimpan profil', toApiError(err).message);
    }
  });

  return (
    <Card id="pribadi" className="scroll-mt-24">
      <CardHeader title="Informasi pribadi" description="Email tidak dapat diubah." />
      <CardBody>
        <form onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" noValidate>
          <Field label="Nama lengkap" error={errors.fullName?.message} required className="sm:col-span-2">{(a) => <Input {...a} autoComplete="name" {...register('fullName')} />}</Field>
          <Field label="Email">{(a) => <Input {...a} value={profile.email} disabled readOnly />}</Field>
          <Field label="Nomor telepon" error={errors.phone?.message}>{(a) => <Input {...a} type="tel" autoComplete="tel" placeholder="08xx xxxx xxxx" {...register('phone')} />}</Field>
          <Field label="Kota" error={errors.city?.message}>{(a) => <Input {...a} placeholder="mis. Mataram" {...register('city')} />}</Field>
          <Field label="Tanggal lahir" error={errors.birthDate?.message}>{(a) => <Input {...a} type="date" {...register('birthDate')} />}</Field>
          <Field label="Alamat" error={errors.address?.message} className="sm:col-span-2">{(a) => <Input {...a} autoComplete="street-address" {...register('address')} />}</Field>
          <Field label="Ringkasan diri" error={errors.summary?.message} hint={`${watch('summary')?.length ?? 0}/2000`} className="sm:col-span-2">
            {(a) => <Textarea {...a} rows={4} placeholder="Ceritakan pengalaman, minat, dan tujuan karier Anda." {...register('summary')} />}
          </Field>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="ghost" onClick={() => reset()} disabled={!isDirty || update.isPending}>Batalkan perubahan</Button>
            <Button type="submit" loading={update.isPending} disabled={!isDirty}>Simpan profil</Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}

// -------------------------------------------------------------------------------------------
const year = z.number({ invalid_type_error: 'Wajib diisi' }).int('Tahun tidak valid').min(1950, 'Minimal 1950').max(2100, 'Maksimal 2100');
const educationSchema = z.object({
  institution: z.string().trim().min(2, 'Nama institusi wajib diisi').max(150),
  level: z.enum(['SMA', 'SMK', 'D3', 'D4', 'S1', 'S2', 'S3']),
  major: z.string().trim().max(150),
  startYear: z.preprocess((v) => (v === '' ? undefined : Number(v)), year),
  endYear: optionalNumber(year),
  gpa: optionalNumber(z.number({ invalid_type_error: 'Angka tidak valid' }).min(0, 'Minimal 0').max(4, 'Maksimal 4')),
}).refine((v) => v.endYear === undefined || v.endYear >= v.startYear, { path: ['endYear'], message: 'Tahun selesai tidak boleh sebelum tahun mulai' });
type EducationForm = z.input<typeof educationSchema>;
type EducationValues = z.output<typeof educationSchema>;

function EducationSection({ items }: { items: Education[] }) {
  const [editing, setEditing] = useState<Education | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Education | null>(null);
  const remove = useRemoveEducation();
  const toast = useToast();

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success('Pendidikan dihapus');
      setDeleting(null);
    } catch (err) {
      toast.error('Gagal menghapus', toApiError(err).message);
    }
  };

  return (
    <Card id="pendidikan" className="scroll-mt-24">
      <CardHeader title="Pendidikan" action={<Button size="sm" variant="secondary" onClick={() => setEditing('new')} icon={<Plus className="size-4" aria-hidden />}>Tambah</Button>} />
      <CardBody>
        {items.length === 0 ? (
          <EmptyState icon={<GraduationCap className="size-6" aria-hidden />} title="Belum ada riwayat pendidikan" description="Tambahkan pendidikan terakhir Anda." />
        ) : (
          <ul className="space-y-3">
            {items.map((e) => (
              <li key={e.id} className="flex items-start gap-4 rounded-2xl border border-line/80 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sand-100 text-pine-800" aria-hidden><GraduationCap className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{e.institution}</p>
                  <p className="text-sm text-muted">{e.level}{e.major ? ` · ${e.major}` : ''}</p>
                  <p className="mt-1 text-xs text-muted">{e.startYear} – {e.endYear ?? 'sekarang'}{e.gpa !== null ? ` · IPK ${e.gpa.toFixed(2)}` : ''}</p>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setEditing(e)} className="rounded-full p-2.5 text-muted hover:bg-pine-50 hover:text-pine-900" aria-label={`Edit ${e.institution}`}><Pencil className="size-4" aria-hidden /></button>
                  <button type="button" onClick={() => setDeleting(e)} className="rounded-full p-2.5 text-muted hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${e.institution}`}><Trash2 className="size-4" aria-hidden /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
      {editing && <EducationModal education={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={Boolean(deleting)} danger title="Hapus pendidikan?" description={`"${deleting?.institution}" akan dihapus dari profil Anda.`} confirmLabel="Hapus" loading={remove.isPending} onConfirm={confirmDelete} onClose={() => setDeleting(null)} />
    </Card>
  );
}

function EducationModal({ education, onClose }: { education: Education | null; onClose: () => void }) {
  const save = useSaveEducation();
  const toast = useToast();
  const { register, handleSubmit, formState: { errors } } = useForm<EducationForm, unknown, EducationValues>({
    resolver: zodResolver(educationSchema),
    defaultValues: education
      ? { institution: education.institution, level: education.level, major: education.major ?? '', startYear: education.startYear, endYear: education.endYear ?? '', gpa: education.gpa ?? '' }
      : { institution: '', level: 'S1', major: '', startYear: '', endYear: '', gpa: '' },
  });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await save.mutateAsync({ id: education?.id, input: { ...v, major: v.major || null, endYear: v.endYear ?? null, gpa: v.gpa ?? null } });
      toast.success(education ? 'Pendidikan diperbarui' : 'Pendidikan ditambahkan');
      onClose();
    } catch (err) {
      toast.error('Gagal menyimpan', toApiError(err).message);
    }
  });

  return (
    <Modal open onClose={onClose} title={education ? 'Edit pendidikan' : 'Tambah pendidikan'}
      footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button type="submit" form="edu-form" loading={save.isPending}>Simpan</Button></>}>
      <form id="edu-form" onSubmit={onSubmit} className="grid gap-5 sm:grid-cols-2" noValidate>
        <Field label="Institusi" error={errors.institution?.message} required className="sm:col-span-2">{(a) => <Input {...a} placeholder="mis. STMIK Lombok" {...register('institution')} />}</Field>
        <Field label="Jenjang" error={errors.level?.message} required>{(a) => <Select {...a} {...register('level')}>{EDUCATION_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}</Select>}</Field>
        <Field label="Jurusan" error={errors.major?.message}>{(a) => <Input {...a} placeholder="mis. Teknik Informatika" {...register('major')} />}</Field>
        <Field label="Tahun mulai" error={errors.startYear?.message} required>{(a) => <Input {...a} type="number" inputMode="numeric" {...register('startYear')} />}</Field>
        <Field label="Tahun selesai" error={errors.endYear?.message} hint="Kosongkan jika masih berjalan">{(a) => <Input {...a} type="number" inputMode="numeric" {...register('endYear')} />}</Field>
        <Field label="IPK / nilai rata-rata" error={errors.gpa?.message} hint="Skala 0–4, opsional">{(a) => <Input {...a} type="number" step="0.01" inputMode="decimal" {...register('gpa')} />}</Field>
      </form>
    </Modal>
  );
}

// -------------------------------------------------------------------------------------------
const skillSchema = z.object({
  name: z.string().trim().min(1, 'Nama keahlian wajib diisi').max(100),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']),
});
type SkillValues = z.infer<typeof skillSchema>;

function SkillSection({ items }: { items: SeekerProfile['skills'] }) {
  const add = useAddSkill();
  const remove = useRemoveSkill();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<SkillValues>({ resolver: zodResolver(skillSchema), defaultValues: { name: '', level: 'INTERMEDIATE' } });

  const onSubmit = handleSubmit(async (v) => {
    try {
      await add.mutateAsync(v);
      toast.success('Keahlian ditambahkan');
      reset({ name: '', level: v.level });
    } catch (err) {
      const e = toApiError(err);
      toast.error('Gagal menambah keahlian', e.status === 409 ? `"${v.name}" sudah ada di profil Anda.` : e.message);
    }
  });

  const onRemove = async (id: string, name: string) => {
    try {
      await remove.mutateAsync(id);
      toast.success(`"${name}" dihapus`);
    } catch (err) {
      toast.error('Gagal menghapus', toApiError(err).message);
    }
  };

  return (
    <Card id="keahlian" className="scroll-mt-24">
      <CardHeader title="Keahlian" description="Tambahkan keahlian yang relevan dengan pekerjaan yang Anda cari." />
      <CardBody>
        <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_180px_auto] sm:items-start" noValidate>
          <Field label="Nama keahlian" error={errors.name?.message}>{(a) => <Input {...a} placeholder="mis. Microsoft Excel" {...register('name')} />}</Field>
          <Field label="Tingkat">{(a) => (
            <Select {...a} {...register('level')}>{(Object.keys(SKILL_LEVEL_LABEL) as SkillLevel[]).map((l) => <option key={l} value={l}>{SKILL_LEVEL_LABEL[l]}</option>)}</Select>
          )}</Field>
          <Button type="submit" className="sm:mt-[26px]" loading={add.isPending} icon={<Plus className="size-4" aria-hidden />}>Tambah</Button>
        </form>
        <div className="mt-5">
          {items.length === 0 ? <p className="text-sm text-muted">Belum ada keahlian.</p> : (
            <ul className="flex flex-wrap gap-2">
              {items.map((s) => (
                <li key={s.id} className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-3.5 pr-1.5 text-sm">
                  <span className="font-medium">{s.name}</span>
                  <Badge tone="pine">{SKILL_LEVEL_LABEL[s.level]}</Badge>
                  <button type="button" onClick={() => onRemove(s.id, s.name)} disabled={remove.isPending} className="-my-2 -mr-1 rounded-full p-2.5 text-muted hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus keahlian ${s.name}`}>
                    <X className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

// -------------------------------------------------------------------------------------------
const resumeSchema = z.object({
  source: z.enum(['file', 'link']),
  title: z.string().trim().min(2, 'Judul minimal 2 karakter').max(150),
  fileUrl: z.string().trim().max(500),
  file: z.custom<FileList | undefined>(),
  isPrimary: z.boolean(),
}).superRefine((v, ctx) => {
  const fail = (path: 'file' | 'fileUrl', message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
  if (v.source === 'link') {
    if (!/^https?:\/\//i.test(v.fileUrl) || !z.string().url().safeParse(v.fileUrl).success) fail('fileUrl', 'Masukkan URL lengkap, mis. https://drive.google.com/…');
    return;
  }
  const f = v.file?.[0];
  if (!f) fail('file', 'Pilih berkas PDF');
  else if (!/\.pdf$/i.test(f.name)) fail('file', 'Berkas harus berformat PDF');
  else if (f.size > MAX_RESUME_BYTES) fail('file', 'Ukuran berkas maksimal 5 MB');
});
type ResumeValues = z.infer<typeof resumeSchema>;

function ResumeSection({ items }: { items: SeekerProfile['resumes'] }) {
  const remove = useRemoveResume();
  const toast = useToast();
  const [form, setForm] = useState<{ id: number; source: ResumeValues['source'] }>({ id: 0, source: 'file' });
  const [deleting, setDeleting] = useState<{ id: string; title: string } | null>(null);

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast.success('CV dihapus');
      setDeleting(null);
    } catch (err) {
      toast.error('Gagal menghapus', toApiError(err).message);
    }
  };

  return (
    <Card id="cv" className="scroll-mt-24">
      <CardHeader title="CV / resume" description="Unggah PDF atau tempel tautan CV. Hanya Anda dan perusahaan yang Anda lamar yang dapat membuka CV unggahan." />
      <CardBody>
        {items.length > 0 && (
          <ul className="mb-6 space-y-2">
            {items.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-2xl border border-line/80 p-3 pl-4">
                <FileText className="size-5 shrink-0 text-pine-600" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-sm font-semibold">{r.title}{r.isPrimary && <Badge tone="sand"><Star className="size-3" aria-hidden />Utama</Badge>}</p>
                  <p className="truncate text-xs text-muted" title={r.fileName ?? r.fileUrl}>{r.fileName ? `${r.fileName}${r.fileSize ? ` · ${formatBytes(r.fileSize)}` : ''}` : r.fileUrl}</p>
                </div>
                <ResumeLink resume={r} className="rounded-full p-2.5 text-muted hover:bg-pine-50 hover:text-pine-900" label={`Buka ${r.title}`}><ExternalLink className="size-4" aria-hidden /></ResumeLink>
                <button type="button" onClick={() => setDeleting({ id: r.id, title: r.title })} className="rounded-full p-2.5 text-muted hover:bg-rose-50 hover:text-rose-600" aria-label={`Hapus ${r.title}`}><Trash2 className="size-4" aria-hidden /></button>
              </li>
            ))}
          </ul>
        )}
        {/* key berubah setelah sukses: form dibuat ulang dalam keadaan kosong, termasuk input berkas. */}
        <ResumeForm key={form.id} initialSource={form.source} isFirst={items.length === 0} onAdded={(source) => setForm((f) => ({ id: f.id + 1, source }))} />
      </CardBody>
      <ConfirmDialog open={Boolean(deleting)} danger title="Hapus CV?" description={`"${deleting?.title}" akan dihapus dari profil Anda.`} confirmLabel="Hapus" loading={remove.isPending} onConfirm={confirmDelete} onClose={() => setDeleting(null)} />
    </Card>
  );
}

function ResumeForm({ initialSource, isFirst, onAdded }: { initialSource: ResumeValues['source']; isFirst: boolean; onAdded: (source: ResumeValues['source']) => void }) {
  const add = useAddResume();
  const upload = useUploadResume();
  const toast = useToast();
  const { register, handleSubmit, watch, setValue, clearErrors, formState: { errors } } = useForm<ResumeValues>({
    resolver: zodResolver(resumeSchema),
    defaultValues: { source: initialSource, title: '', fileUrl: '', file: undefined, isPrimary: isFirst },
  });
  const source = watch('source');

  const onSubmit = handleSubmit(async (v) => {
    try {
      const common = { title: v.title, isPrimary: v.isPrimary };
      if (v.source === 'file') await upload.mutateAsync({ ...common, file: v.file![0] });
      else await add.mutateAsync({ ...common, fileUrl: v.fileUrl });
      toast.success('CV ditambahkan');
      onAdded(v.source);
    } catch (err) {
      toast.error('Gagal menambah CV', toApiError(err).message);
    }
  });

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
      <div role="group" aria-label="Sumber CV" className="flex gap-1 justify-self-start rounded-full bg-stone-100 p-1 sm:col-span-2">
        {([['file', 'Unggah PDF'], ['link', 'Tautan']] as const).map(([value, text]) => (
          <button key={value} type="button" aria-pressed={source === value} onClick={() => { setValue('source', value); clearErrors(); }}
            className={cn('rounded-full px-4 py-2 text-sm font-medium transition', source === value ? 'bg-white text-pine-900 shadow-soft' : 'text-muted hover:text-ink')}>{text}</button>
        ))}
      </div>
      <Field label="Judul CV" error={errors.title?.message} required>{(a) => <Input {...a} placeholder="mis. CV 2026" {...register('title')} />}</Field>
      {source === 'file' ? (
        <Field key="file" label="Berkas PDF" error={errors.file?.message} hint="PDF, maksimal 5 MB" required>
          {(a) => <Input {...a} type="file" accept="application/pdf,.pdf" className="py-1.5 pl-1.5 text-muted file:mr-3 file:h-full file:cursor-pointer file:rounded-xl file:border-0 file:bg-pine-50 file:px-3 file:text-sm file:font-medium file:text-pine-900" {...register('file')} />}
        </Field>
      ) : (
        <Field key="link" label="Tautan CV" error={errors.fileUrl?.message} required>{(a) => <Input {...a} type="url" placeholder="https://…" {...register('fileUrl')} />}</Field>
      )}
      <label className="flex items-center gap-2.5 text-sm sm:col-span-2">
        <input type="checkbox" className="size-4 rounded accent-pine-700" {...register('isPrimary')} />
        Jadikan CV utama (dipilih otomatis saat melamar)
      </label>
      <div className="sm:col-span-2"><Button type="submit" variant="secondary" loading={add.isPending || upload.isPending} icon={source === 'file' ? <Upload className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}>{source === 'file' ? 'Unggah CV' : 'Tambah CV'}</Button></div>
    </form>
  );
}
