import { useSearchParams } from 'react-router';
import { useApplicationStats, useApplications, useEnrichedApplications } from '../../features/applications/queries';
import { ApplicationList } from '../../features/applications/ApplicationList';
import { StatusFilterTabs } from '../../features/applications/StatusFilterTabs';
import { PageHeader } from '../../components/common/PageHeader';
import { ButtonLink } from '../../components/ui/Button';
import { Pagination } from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import type { ApplicationStatus } from '../../types/api';
import { APPLICATION_STATUSES, APPLICATION_STATUS_LABEL } from '../../utils/format';

const LIMIT = 10;

export function SeekerApplicationsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('status') as ApplicationStatus | null;
  const status = raw && APPLICATION_STATUSES.includes(raw) ? raw : undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const list = useApplications({ status, page, limit: LIMIT });
  const stats = useApplicationStats();
  const ids = list.data?.items.map((a) => a.id) ?? [];
  const enrich = useEnrichedApplications(ids, { lowongan: true });
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / LIMIT)) : 1;

  const set = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    setParams(p);
  };

  return (
    <>
      <PageHeader title="Lamaran saya" description="Semua lamaran yang pernah Anda kirim beserta statusnya." actions={<ButtonLink to="/pencari/lowongan" variant="outline">Cari lowongan lain</ButtonLink>} />
      <StatusFilterTabs value={status} onChange={(s) => set({ status: s, page: undefined })} counts={stats.isLoading ? undefined : { ALL: stats.total, ...stats.counts }} />
      <div className="mt-5">
        {list.isLoading ? <ListSkeleton rows={4} />
          : list.error ? <ErrorState error={list.error} onRetry={() => list.refetch()} />
          : list.data!.items.length === 0 ? (
            <EmptyState title={status ? `Tidak ada lamaran berstatus "${APPLICATION_STATUS_LABEL[status]}"` : 'Anda belum mengirim lamaran'}
              description={status ? 'Coba pilih status lain.' : 'Temukan lowongan yang cocok lalu kirim lamaran pertama Anda.'}
              action={!status ? <ButtonLink to="/pencari/lowongan">Cari lowongan</ButtonLink> : undefined} />
          ) : (
            <>
              <ApplicationList items={list.data!.items} enrich={enrich.data} enrichLoading={enrich.isLoading} enrichFailed={Boolean(enrich.error)} view="seeker" detailBase="/pencari/lamaran" />
              <Pagination className="mt-6" page={page} totalPages={totalPages} onChange={(p) => set({ page: String(p) })} />
            </>
          )}
      </div>
    </>
  );
}
