import { useSearchParams } from 'react-router';
import { Users } from 'lucide-react';
import { useApplications, useEnrichedApplications } from '../../features/applications/queries';
import { useMyJobs } from '../../features/jobs/queries';
import { ApplicationList } from '../../features/applications/ApplicationList';
import { StatusFilterTabs } from '../../features/applications/StatusFilterTabs';
import { PageHeader } from '../../components/common/PageHeader';
import { Select } from '../../components/ui/Field';
import { Pagination } from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import type { ApplicationStatus } from '../../types/api';
import { APPLICATION_STATUSES } from '../../utils/format';

const LIMIT = 10;

export function CompanyApplicantsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('status') as ApplicationStatus | null;
  const status = raw && APPLICATION_STATUSES.includes(raw) ? raw : undefined;
  const vacancyId = params.get('vacancyId') ?? undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const jobs = useMyJobs();
  const list = useApplications({ status, vacancyId, page, limit: LIMIT });
  const ids = list.data?.items.map((a) => a.id) ?? [];
  const enrich = useEnrichedApplications(ids, { pencari: true, lowongan: !vacancyId });
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / LIMIT)) : 1;
  const selectedJob = jobs.data?.find((j) => j.id === vacancyId);

  const set = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader title="Pelamar" description={selectedJob ? `Pelamar untuk "${selectedJob.title}"` : 'Semua lamaran yang masuk ke lowongan perusahaan Anda.'} />
      <div className="mb-5 grid gap-3 lg:grid-cols-[1fr_320px] lg:items-center">
        <StatusFilterTabs value={status} onChange={(s) => set({ status: s, page: undefined })} />
        <label>
          <span className="sr-only">Filter lowongan</span>
          <Select value={vacancyId ?? ''} onChange={(e) => set({ vacancyId: e.target.value || undefined, page: undefined })} disabled={jobs.isLoading}>
            <option value="">Semua lowongan</option>
            {jobs.data?.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
          </Select>
        </label>
      </div>
      {list.isLoading ? <ListSkeleton rows={4} />
        : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
        : list.data!.items.length === 0 ? (
          <EmptyState icon={<Users className="size-6" aria-hidden />} title="Belum ada pelamar" description={status || vacancyId ? 'Tidak ada pelamar untuk filter ini.' : 'Lamaran akan muncul di sini setelah pencari kerja melamar lowongan Anda.'} />
        ) : (
          <>
            <p className="mb-3 text-sm text-muted"><span className="font-semibold text-ink">{list.data!.total}</span> pelamar</p>
            <ApplicationList items={list.data!.items} enrich={enrich.data} enrichLoading={enrich.isLoading} enrichFailed={Boolean(enrich.error)} view="company" detailBase="/perusahaan/pelamar" />
            <Pagination className="mt-6" page={page} totalPages={totalPages} onChange={(p) => set({ page: String(p) })} />
          </>
        )}
    </>
  );
}
