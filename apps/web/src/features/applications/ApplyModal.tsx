import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Field, Select, Textarea } from '../../components/ui/Field';
import { Spinner } from '../../components/ui/Loading';
import { useToast } from '../../components/ui/Toast';
import { useSeekerProfile } from '../seeker/queries';
import { useApply } from './queries';
import { toApiError } from '../../services/api-client';

const schema = z.object({
  resumeId: z.string().optional(),
  coverLetter: z.string().max(5000, 'Maksimal 5000 karakter').optional(),
});
type Values = z.infer<typeof schema>;

export function ApplyModal({ open, onClose, vacancyId, jobTitle }: { open: boolean; onClose: () => void; vacancyId: string; jobTitle: string }) {
  const profile = useSeekerProfile();
  const apply = useApply();
  const toast = useToast();
  const navigate = useNavigate();
  const primary = profile.data?.resumes.find((r) => r.isPrimary)?.id;
  const { register, handleSubmit, formState: { errors }, watch } = useForm<Values>({
    resolver: zodResolver(schema),
    values: { resumeId: primary ?? '', coverLetter: '' },
    resetOptions: { keepDirtyValues: true },
  });

  const onSubmit = handleSubmit(async (v) => {
    try {
      const app = await apply.mutateAsync({ vacancyId, resumeId: v.resumeId || undefined, coverLetter: v.coverLetter?.trim() || undefined });
      toast.success('Lamaran terkirim', `Lamaran untuk "${jobTitle}" berhasil dikirim.`);
      onClose();
      navigate(`/pencari/lamaran/${app.id}`);
    } catch (err) {
      toast.error('Lamaran gagal dikirim', toApiError(err).message);
    }
  });

  const resumes = profile.data?.resumes ?? [];
  const letter = watch('coverLetter') ?? '';

  return (
    <Modal open={open} onClose={onClose} title="Lamar pekerjaan" description={jobTitle}
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={apply.isPending}>Batal</Button>
        <Button type="submit" form="apply-form" loading={apply.isPending}>Kirim lamaran</Button>
      </>}>
      {profile.isLoading ? <Spinner /> : (
        <form id="apply-form" onSubmit={onSubmit} className="space-y-5" noValidate>
          <Field label="CV yang dilampirkan" hint={resumes.length ? 'CV utama dipilih otomatis.' : undefined}>
            {(a) => resumes.length ? (
              <Select {...a} {...register('resumeId')}>
                <option value="">Tanpa CV</option>
                {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}{r.isPrimary ? ' (utama)' : ''}</option>)}
              </Select>
            ) : (
              <p id={a.id} className="rounded-field border border-dashed border-line bg-sand-50 px-4 py-3 text-sm text-muted">
                Anda belum menambahkan CV. <Link to="/pencari/profil#cv" className="font-semibold text-pine-700 underline-offset-2 hover:underline" onClick={onClose}>Tambahkan CV di profil</Link> agar peluang Anda lebih besar.
              </p>
            )}
          </Field>
          <Field label="Surat lamaran (opsional)" error={errors.coverLetter?.message} hint={`${letter.length}/5000 karakter`}>
            {(a) => <Textarea {...a} rows={6} placeholder="Ceritakan singkat mengapa Anda cocok untuk posisi ini…" {...register('coverLetter')} />}
          </Field>
          <p className="text-xs text-muted">Dengan mengirim lamaran, profil Anda dapat dilihat oleh perusahaan pemilik lowongan ini.</p>
        </form>
      )}
    </Modal>
  );
}
