import { useParams } from 'react-router';
import { Banknote, Briefcase, Building2, ExternalLink, FileText, MapPin } from 'lucide-react';
import { useApplicationComposite } from '../../features/applications/queries';
import { ResumeLink } from '../../features/seeker/ResumeLink';
import { PageHeader } from '../../components/common/PageHeader';
import { StatusTimeline } from '../../components/common/StatusTimeline';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ApplicationStatusBadge, VacancyStatusBadge } from '../../components/ui/Badge';
import { ButtonLink } from '../../components/ui/Button';
import { Avatar } from '../../components/ui/Avatar';
import { PageLoader } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { toApiError } from '../../services/api-client';
import { EMPLOYMENT_LABEL, formatDate, formatSalary } from '../../utils/format';

const STATUS_MESSAGE = {
  PENDING: 'Lamaran Anda sudah diterima sistem dan menunggu ditinjau perusahaan.',
  REVIEWED: 'Perusahaan sedang meninjau lamaran Anda.',
  ACCEPTED: 'Selamat! Lamaran Anda diterima. Perusahaan akan menghubungi Anda melalui kontak di profil.',
  REJECTED: 'Lamaran Anda belum berhasil kali ini. Jangan menyerah, coba lowongan lainnya.',
};

/** Detail lamaran dari endpoint komposisi GET /api/v1/lamaran/:id/lengkap. */
export function SeekerApplicationDetailPage() {
  const { id } = useParams();
  const q = useApplicationComposite(id);
  const back = { to: '/pencari/lamaran', label: 'Kembali ke lamaran saya' };

  if (q.isLoading) return <PageLoader label="Memuat detail lamaran…" />;
  if (q.error) {
    const e = toApiError(q.error);
    return (
      <>
        <PageHeader title="Detail lamaran" back={back} />
        {e.status === 404 || e.status === 403
          ? <EmptyState title="Lamaran tidak ditemukan" description="Lamaran ini tidak ada atau bukan milik Anda." />
          : <ErrorState error={q.error} onRetry={() => q.refetch()} />}
      </>
    );
  }
  const { application: app, job, seeker } = q.data!;
  const salary = formatSalary(job.salaryMin, job.salaryMax);

  return (
    <>
      <PageHeader title={job.title} description={`Dikirim ${formatDate(app.appliedAt)}`} back={back}
        actions={job.status === 'OPEN' ? <ButtonLink to={`/pencari/lowongan/${job.id}`} variant="outline">Lihat lowongan</ButtonLink> : undefined} />

      <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-pine-950 px-6 py-5 text-white">
              <div>
                <p className="text-xs uppercase tracking-[0.12em] text-pine-200">Status lamaran</p>
                <p className="mt-1 text-sm text-pine-100/90">{STATUS_MESSAGE[app.status]}</p>
              </div>
              <ApplicationStatusBadge status={app.status} />
            </div>
            <CardBody>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Row icon={<Building2 className="size-4" />} label="Perusahaan" value={job.company} />
                <Row icon={<MapPin className="size-4" />} label="Lokasi" value={job.location} />
                <Row icon={<Briefcase className="size-4" />} label="Tipe" value={EMPLOYMENT_LABEL[job.employmentType]} />
                <Row icon={<Banknote className="size-4" />} label="Gaji" value={salary ?? 'Tidak dicantumkan'} />
              </dl>
              {job.status !== 'OPEN' && <div className="mt-4 flex items-center gap-2 text-sm text-muted">Status lowongan: <VacancyStatusBadge status={job.status} /></div>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Lampiran lamaran" />
            <CardBody className="space-y-5">
              <div>
                <p className="text-sm font-medium">CV</p>
                {seeker.resume ? (
                  <ResumeLink resume={seeker.resume} className="mt-2 inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:border-pine-300">
                    <FileText className="size-4 text-pine-600" aria-hidden />{seeker.resume.title}<ExternalLink className="size-3.5 text-muted" aria-hidden />
                  </ResumeLink>
                ) : <p className="mt-1 text-sm text-muted">Tidak ada CV yang dilampirkan.</p>}
              </div>
              <div>
                <p className="text-sm font-medium">Surat lamaran</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink/80">{app.coverLetter || <span className="text-muted">Tidak ada surat lamaran.</span>}</p>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title="Riwayat status" />
          <CardBody><StatusTimeline histories={app.histories} /></CardBody>
          <div className="flex items-center gap-3 border-t border-line/70 px-6 py-4">
            <Avatar name={job.company} size="sm" square />
            <p className="text-xs text-muted">Data digabung dari layanan lamaran, pencari, dan lowongan.</p>
          </div>
        </Card>
      </div>
    </>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-pine-50 text-pine-700" aria-hidden>{icon}</span>
      <div><dt className="text-xs text-muted">{label}</dt><dd className="text-sm font-semibold">{value}</dd></div>
    </div>
  );
}
