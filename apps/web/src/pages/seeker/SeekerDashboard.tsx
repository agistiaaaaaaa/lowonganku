import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, Circle, Clock, Eye, FileText, PartyPopper } from 'lucide-react';
import { useSeekerProfile } from '../../features/seeker/queries';
import { useApplicationStats, useApplications, useEnrichedApplications } from '../../features/applications/queries';
import { useJobs } from '../../features/jobs/queries';
import { ApplicationList } from '../../features/applications/ApplicationList';
import { JobCard } from '../../components/common/JobCard';
import { StatCard } from '../../components/common/StatCard';
import { PageHeader } from '../../components/common/PageHeader';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import { ListSkeleton, Skeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import type { SeekerProfile } from '../../types/api';

function completeness(p: SeekerProfile) {
  const items = [
    { label: 'Nomor telepon', done: Boolean(p.phone) },
    { label: 'Kota domisili', done: Boolean(p.city) },
    { label: 'Ringkasan diri', done: Boolean(p.summary) },
    { label: 'Riwayat pendidikan', done: p.educations.length > 0 },
    { label: 'Keahlian', done: p.skills.length > 0 },
    { label: 'CV / resume', done: p.resumes.length > 0 },
  ];
  return { items, percent: Math.round((items.filter((i) => i.done).length / items.length) * 100) };
}

export function SeekerDashboard() {
  const profile = useSeekerProfile();
  const stats = useApplicationStats();
  const recent = useApplications({ limit: 5 });
  const ids = recent.data?.items.map((a) => a.id) ?? [];
  const enrich = useEnrichedApplications(ids, { lowongan: true });
  const jobs = useJobs({ page: 1, limit: 4 });

  const c = profile.data ? completeness(profile.data) : null;

  return (
    <>
      <PageHeader title={profile.data ? `Halo, ${profile.data.fullName.split(' ')[0]}` : 'Ringkasan'} description="Pantau lamaran Anda dan temukan peluang baru."
        actions={<ButtonLink to="/pencari/lowongan">Cari lowongan</ButtonLink>} />

      {stats.error ? <ErrorState error={stats.error} onRetry={stats.refetch} className="mb-6" /> : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Total lamaran" value={stats.total} icon={<FileText className="size-5" />} loading={stats.isLoading} to="/pencari/lamaran" />
          <StatCard label="Menunggu" value={stats.counts.PENDING} icon={<Clock className="size-5" />} loading={stats.isLoading} tone="amber" to="/pencari/lamaran?status=PENDING" />
          <StatCard label="Ditinjau" value={stats.counts.REVIEWED} icon={<Eye className="size-5" />} loading={stats.isLoading} tone="sky" to="/pencari/lamaran?status=REVIEWED" />
          <StatCard label="Diterima" value={stats.counts.ACCEPTED} icon={<PartyPopper className="size-5" />} loading={stats.isLoading} tone="emerald" to="/pencari/lamaran?status=ACCEPTED" />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Lamaran terbaru" action={<Link to="/pencari/lamaran" className="-my-2 inline-flex py-2 text-sm font-semibold text-pine-700 hover:underline">Lihat semua</Link>} />
          <CardBody>
            {recent.isLoading ? <ListSkeleton rows={2} />
              : recent.error ? <ErrorState error={recent.error} onRetry={() => recent.refetch()} />
              : recent.data!.items.length === 0 ? <EmptyState title="Belum ada lamaran" description="Mulai lamar lowongan yang sesuai dengan Anda." action={<ButtonLink to="/pencari/lowongan" size="sm">Cari lowongan</ButtonLink>} />
              : <ApplicationList items={recent.data!.items} enrich={enrich.data} enrichLoading={enrich.isLoading} enrichFailed={Boolean(enrich.error)} view="seeker" detailBase="/pencari/lamaran" />}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Kelengkapan profil" description="Profil lengkap lebih mudah dilirik perusahaan." />
          <CardBody>
            {profile.isLoading ? <Skeleton className="h-32" />
              : profile.error ? <ErrorState error={profile.error} onRetry={() => profile.refetch()} />
              : c && (
                <>
                  <div className="flex items-end justify-between">
                    <p className="font-display text-4xl font-bold">{c.percent}%</p>
                    <p className="text-sm text-muted">{c.items.filter((i) => i.done).length}/{c.items.length} lengkap</p>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100} aria-label="Kelengkapan profil">
                    <div className="h-full rounded-full bg-gradient-to-r from-pine-500 to-sand-300 transition-all" style={{ width: `${c.percent}%` }} />
                  </div>
                  <ul className="mt-5 space-y-2.5">
                    {c.items.map((i) => (
                      <li key={i.label} className="flex items-center gap-2.5 text-sm">
                        {i.done ? <CheckCircle2 className="size-4 text-pine-500" aria-hidden /> : <Circle className="size-4 text-stone-300" aria-hidden />}
                        <span className={i.done ? 'text-muted line-through' : ''}>{i.label}</span>
                      </li>
                    ))}
                  </ul>
                  {c.percent < 100 && <ButtonLink to="/pencari/profil" variant="secondary" size="sm" className="mt-5 w-full">Lengkapi profil</ButtonLink>}
                </>
              )}
          </CardBody>
        </Card>
      </div>

      <section className="mt-10" aria-labelledby="rekomendasi">
        <div className="mb-4 flex items-center justify-between">
          <h2 id="rekomendasi" className="text-lg font-semibold">Lowongan terbaru</h2>
          <Link to="/pencari/lowongan" className="-my-2 inline-flex items-center gap-1 py-2 text-sm font-semibold text-pine-700 hover:underline">Jelajahi <ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        {jobs.isLoading ? <ListSkeleton rows={2} />
          : jobs.error ? <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
          : jobs.data!.data.length === 0 ? <EmptyState title="Belum ada lowongan dibuka" />
          : <div className="grid gap-4 md:grid-cols-2">{jobs.data!.data.map((j) => <JobCard key={j.id} job={j} to={`/pencari/lowongan/${j.id}`} />)}</div>}
      </section>
    </>
  );
}
