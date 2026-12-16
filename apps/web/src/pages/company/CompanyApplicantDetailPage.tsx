import { useState } from 'react';
import { useParams } from 'react-router';
import { Cake, ExternalLink, FileText, GraduationCap, Mail, MapPin, Phone } from 'lucide-react';
import { useApplicationComposite, useUpdateApplicationStatus } from '../../features/applications/queries';
import { useSeekerById } from '../../features/seeker/queries';
import { ResumeLink } from '../../features/seeker/ResumeLink';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusTimeline } from '../../components/common/StatusTimeline';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ApplicationStatusBadge, Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { Field, Textarea } from '../../components/ui/Field';
import { PageLoader, Skeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { toApiError } from '../../services/api-client';
import type { ApplicationStatus } from '../../types/api';
import { APPLICATION_STATUS_LABEL, NEXT_STATUS_OPTIONS, SKILL_LEVEL_LABEL, formatDate } from '../../utils/format';

export function CompanyApplicantDetailPage() {
  const { id } = useParams();
  const composite = useApplicationComposite(id);
  const seekerId = composite.data?.seeker.id;
  const fullProfile = useSeekerById(seekerId);
  const back = { to: '/perusahaan/pelamar', label: 'Kembali ke daftar pelamar' };

  if (composite.isLoading) return <PageLoader label="Memuat data pelamar…" />;
  if (composite.error) {
    const e = toApiError(composite.error);
    return <><PageHeader title="Detail pelamar" back={back} />
      {e.status === 404 || e.status === 403 ? <EmptyState title="Lamaran tidak ditemukan" description="Lamaran ini tidak ada atau bukan untuk lowongan perusahaan Anda." /> : <ErrorState error={composite.error} onRetry={() => composite.refetch()} />}</>;
  }
  const { application: app, seeker, job } = composite.data!;
  const p = fullProfile.data;

  return (
    <>
      <PageHeader title={seeker.name} description={`Melamar ${job.title} · ${formatDate(app.appliedAt)}`} back={back} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-6">
          <Card>
            <CardBody className="flex flex-col gap-5 sm:flex-row sm:items-center">
              <Avatar name={seeker.name} size="xl" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h2 className="text-xl font-bold">{seeker.name}</h2><ApplicationStatusBadge status={app.status} /></div>
                <ul className="mt-3 grid gap-2 text-sm text-muted sm:grid-cols-2">
                  <li className="flex items-center gap-2"><Mail className="size-4" aria-hidden /><a href={`mailto:${seeker.email}`} className="-my-1.5 min-w-0 py-1.5 wrap-anywhere hover:text-pine-700">{seeker.email}</a></li>
                  {seeker.phone && <li className="flex items-center gap-2"><Phone className="size-4" aria-hidden /><a href={`tel:${seeker.phone}`} className="-my-1.5 py-1.5 hover:text-pine-700">{seeker.phone}</a></li>}
                  {(p?.address || seeker.city) && <li className="flex items-center gap-2"><MapPin className="size-4" aria-hidden />{[p?.address, seeker.city].filter(Boolean).join(', ')}</li>}
                  {p?.birthDate && <li className="flex items-center gap-2"><Cake className="size-4" aria-hidden />{formatDate(p.birthDate, { day: 'numeric', month: 'long', year: 'numeric' })}</li>}
                </ul>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Profil pelamar" />
            <CardBody className="space-y-6">
              <section>
                <h3 className="text-sm font-semibold">Ringkasan</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink/80">{seeker.summary || <span className="text-muted">Pelamar belum menulis ringkasan.</span>}</p>
              </section>
              <section>
                <h3 className="text-sm font-semibold">Pendidikan</h3>
                {seeker.educations.length === 0 ? <p className="mt-1.5 text-sm text-muted">Belum diisi.</p> : (
                  <ul className="mt-2 space-y-2">
                    {seeker.educations.map((e) => (
                      <li key={e.id} className="flex items-start gap-3 text-sm">
                        <GraduationCap className="mt-0.5 size-4 shrink-0 text-pine-500" aria-hidden />
                        <span><span className="font-medium">{e.institution}</span> · {e.level}{e.major ? ` ${e.major}` : ''} <span className="text-muted">({e.startYear}–{e.endYear ?? 'sekarang'}{e.gpa !== null ? `, IPK ${Number(e.gpa).toFixed(2)}` : ''})</span></span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              <section>
                <h3 className="text-sm font-semibold">Keahlian</h3>
                {seeker.skills.length === 0 ? <p className="mt-1.5 text-sm text-muted">Belum diisi.</p> : (
                  <div className="mt-2 flex flex-wrap gap-2">{seeker.skills.map((s) => <Badge key={s.id} tone="pine">{s.name} · {SKILL_LEVEL_LABEL[s.level]}</Badge>)}</div>
                )}
              </section>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Lamaran" description={`Untuk posisi ${job.title}`} />
            <CardBody className="space-y-5">
              <div>
                <p className="text-sm font-semibold">CV terlampir</p>
                {seeker.resume ? (
                  <ResumeLink resume={seeker.resume} className="mt-2 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:border-pine-300">
                    <FileText className="size-4 text-pine-600" aria-hidden />{seeker.resume.title}<ExternalLink className="size-3.5 text-muted" aria-hidden />
                  </ResumeLink>
                ) : <p className="mt-1 text-sm text-muted">Pelamar tidak melampirkan CV.</p>}
                {fullProfile.isLoading ? <Skeleton className="mt-3 h-4 w-40" /> : p && p.resumes.filter((r) => r.id !== seeker.resume?.id).length > 0 && (
                  <p className="mt-3 text-xs text-muted">CV lain di profil: {p.resumes.filter((r) => r.id !== seeker.resume?.id).map((r, i) => (
                    <span key={r.id}>{i > 0 && ', '}<ResumeLink resume={r} className="font-medium text-pine-700 hover:underline">{r.title}</ResumeLink></span>
                  ))}</p>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">Surat lamaran</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">{app.coverLetter || <span className="text-muted">Tidak ada surat lamaran.</span>}</p>
              </div>
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <StatusPanel id={app.id} status={app.status} />
          <Card>
            <CardHeader title="Riwayat status" />
            <CardBody><StatusTimeline histories={app.histories} /></CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

function StatusPanel({ id, status }: { id: string; status: ApplicationStatus }) {
  const update = useUpdateApplicationStatus();
  const toast = useToast();
  const [note, setNote] = useState('');
  const [target, setTarget] = useState<ApplicationStatus | null>(null);
  const options = NEXT_STATUS_OPTIONS[status];

  const submit = async () => {
    if (!target) return;
    try {
      await update.mutateAsync({ id, status: target, note: note.trim() || undefined });
      toast.success('Status diperbarui', `Lamaran kini berstatus "${APPLICATION_STATUS_LABEL[target]}".`);
      setNote('');
      setTarget(null);
    } catch (err) {
      toast.error('Gagal memperbarui status', toApiError(err).message);
      setTarget(null);
    }
  };

  const variant = (s: ApplicationStatus) => (s === 'REJECTED' ? 'outline' : s === 'ACCEPTED' ? 'primary' : 'secondary');

  return (
    <Card>
      <CardHeader title="Perbarui status" description={`Status saat ini: ${APPLICATION_STATUS_LABEL[status]}`} />
      <CardBody>
        {options.length === 0 ? (
          <p className="text-sm text-muted">Status <strong>{APPLICATION_STATUS_LABEL[status]}</strong> bersifat final dan tidak dapat diubah lagi.</p>
        ) : (
          <div className="space-y-4">
            <Field label="Catatan untuk pelamar (opsional)" hint={`${note.length}/500`}>
              {(a) => <Textarea {...a} rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="mis. Silakan datang wawancara hari Senin pukul 09.00" />}
            </Field>
            <div className="grid gap-2">
              {options.map((s) => (
                <Button key={s} variant={variant(s)} className={s === 'REJECTED' ? 'border-rose-200 text-rose-700 hover:border-rose-300 hover:bg-rose-50' : ''} onClick={() => setTarget(s)} disabled={update.isPending}>
                  {s === 'REVIEWED' ? 'Tandai sedang ditinjau' : s === 'ACCEPTED' ? 'Terima pelamar' : 'Tolak lamaran'}
                </Button>
              ))}
            </div>
          </div>
        )}
      </CardBody>
      <ConfirmDialog open={Boolean(target)} danger={target === 'REJECTED'} loading={update.isPending} onConfirm={submit} onClose={() => setTarget(null)}
        title={`Ubah status menjadi "${target ? APPLICATION_STATUS_LABEL[target] : ''}"?`}
        confirmLabel="Ya, ubah status"
        description={target === 'ACCEPTED' || target === 'REJECTED' ? 'Status ini bersifat final dan tidak dapat diubah lagi setelah disimpan.' : 'Pelamar akan melihat perubahan status ini di dashboard mereka.'} />
    </Card>
  );
}
