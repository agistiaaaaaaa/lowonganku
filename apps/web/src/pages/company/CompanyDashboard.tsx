import { Link } from 'react-router';
import { Briefcase, CheckCircle2, Clock, Plus, Users } from 'lucide-react';
import { useCompanyProfile } from '../../features/company/queries';
import { useMyJobs } from '../../features/jobs/queries';
import { useApplicationStats, useApplications, useEnrichedApplications } from '../../features/applications/queries';
import { ApplicationList } from '../../features/applications/ApplicationList';
import { PageHeader } from '../../components/common/PageHeader';
import { StatCard } from '../../components/common/StatCard';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { ButtonLink } from '../../components/ui/Button';
import { VacancyStatusBadge } from '../../components/ui/Badge';
import { ListSkeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { APPLICATION_STATUSES, APPLICATION_STATUS_LABEL } from '../../utils/format';

export function CompanyDashboard() {
  const company = useCompanyProfile();
  const jobs = useMyJobs();
  const stats = useApplicationStats();
  const recent = useApplications({ limit: 5 });
  const ids = recent.data?.items.map((a) => a.id) ?? [];
  const enrich = useEnrichedApplications(ids, { pencari: true, lowongan: true });

  const open = jobs.data?.filter((j) => j.status === 'OPEN').length ?? 0;
  const barColor = { PENDING: 'bg-amber-400', REVIEWED: 'bg-sky-400', ACCEPTED: 'bg-emerald-500', REJECTED: 'bg-rose-400' } as const;

  return (
    <>
      <PageHeader title={company.data?.company.name ?? 'Ringkasan'} description="Ringkasan lowongan dan pelamar perusahaan Anda."
        actions={<ButtonLink to="/perusahaan/lowongan/baru" icon={<Plus className="size-4" aria-hidden />}>Pasang lowongan</ButtonLink>} />

      {(jobs.error || stats.error) && <ErrorState className="mb-6" error={jobs.error ?? stats.error} onRetry={() => { jobs.refetch(); stats.refetch(); }} />}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total lowongan" value={jobs.data?.length ?? 0} icon={<Briefcase className="size-5" />} loading={jobs.isLoading} to="/perusahaan/lowongan" />
        <StatCard label="Lowongan dibuka" value={open} icon={<CheckCircle2 className="size-5" />} loading={jobs.isLoading} tone="emerald" to="/perusahaan/lowongan" />
        <StatCard label="Total pelamar" value={stats.total} icon={<Users className="size-5" />} loading={stats.isLoading} tone="sky" to="/perusahaan/pelamar" />
        <StatCard label="Perlu ditinjau" value={stats.counts.PENDING} icon={<Clock className="size-5" />} loading={stats.isLoading} tone="amber" to="/perusahaan/pelamar?status=PENDING" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="Pelamar terbaru" action={<Link to="/perusahaan/pelamar" className="-my-2 inline-flex py-2 text-sm font-semibold text-pine-700 hover:underline">Lihat semua</Link>} />
          <CardBody>
            {recent.isLoading ? <ListSkeleton rows={2} />
              : recent.error ? <ErrorState error={recent.error} onRetry={() => recent.refetch()} />
              : recent.data!.items.length === 0 ? <EmptyState icon={<Users className="size-6" aria-hidden />} title="Belum ada pelamar" description="Pelamar akan muncul di sini setelah lowongan Anda dilamar." />
              : <ApplicationList items={recent.data!.items} enrich={enrich.data} enrichLoading={enrich.isLoading} enrichFailed={Boolean(enrich.error)} view="company" detailBase="/perusahaan/pelamar" />}
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Status lamaran" />
            <CardBody>
              {stats.isLoading ? <ListSkeleton rows={1} /> : stats.total === 0 ? <p className="text-sm text-muted">Belum ada lamaran masuk.</p> : (
                <>
                  <div className="flex h-3 overflow-hidden rounded-full bg-stone-100" aria-hidden>
                    {APPLICATION_STATUSES.map((s) => <div key={s} className={barColor[s]} style={{ width: `${(stats.counts[s] / stats.total) * 100}%` }} />)}
                  </div>
                  <ul className="mt-5 space-y-3">
                    {APPLICATION_STATUSES.map((s) => (
                      <li key={s}>
                        <Link to={`/perusahaan/pelamar?status=${s}`} className="flex items-center justify-between rounded-xl px-2 py-1.5 text-sm transition hover:bg-pine-50">
                          <span className="flex items-center gap-2.5"><span className={`size-2.5 rounded-full ${barColor[s]}`} aria-hidden />{APPLICATION_STATUS_LABEL[s]}</span>
                          <span className="font-semibold">{stats.counts[s]}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Lowongan Anda" action={<Link to="/perusahaan/lowongan" className="-my-2 inline-flex py-2 text-sm font-semibold text-pine-700 hover:underline">Kelola</Link>} />
            <CardBody>
              {jobs.isLoading ? <ListSkeleton rows={1} /> : !jobs.data?.length ? (
                <EmptyState title="Belum ada lowongan" action={<ButtonLink to="/perusahaan/lowongan/baru" size="sm">Pasang lowongan pertama</ButtonLink>} />
              ) : (
                <ul className="space-y-2">
                  {jobs.data.slice(0, 5).map((j) => (
                    <li key={j.id}>
                      <Link to={`/perusahaan/pelamar?vacancyId=${j.id}`} className="flex items-center justify-between gap-3 rounded-xl px-2 py-2 text-sm transition hover:bg-pine-50">
                        <span className="line-clamp-2 font-medium">{j.title}</span>
                        <VacancyStatusBadge status={j.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}
