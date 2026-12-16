import { useState } from 'react';
import { Link } from 'react-router';
import { Briefcase, Eye, EyeOff, MapPin, MoreHorizontal, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useDeleteJob, useMyJobs, useUpdateJobStatus } from '../../features/jobs/queries';
import { PageHeader } from '../../components/common/PageHeader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { Card } from '../../components/ui/Card';
import { Badge, VacancyStatusBadge } from '../../components/ui/Badge';
import { ButtonLink } from '../../components/ui/Button';
import { Dropdown } from '../../components/ui/Dropdown';
import { ListSkeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useToast } from '../../components/ui/Toast';
import { cn } from '../../components/ui/cn';
import { toApiError } from '../../services/api-client';
import type { Vacancy, VacancyStatus } from '../../types/api';
import { EMPLOYMENT_LABEL, VACANCY_STATUS_LABEL, formatDate, formatSalary, isDeadlinePassed } from '../../utils/format';

export function CompanyJobsPage() {
  const jobs = useMyJobs();
  const setStatus = useUpdateJobStatus();
  const del = useDeleteJob();
  const toast = useToast();
  const [filter, setFilter] = useState<VacancyStatus | 'ALL'>('ALL');
  const [deleting, setDeleting] = useState<Vacancy | null>(null);

  const toggle = async (v: Vacancy) => {
    const next = v.status === 'OPEN' ? 'CLOSED' : 'OPEN';
    try {
      await setStatus.mutateAsync({ id: v.id, status: next });
      toast.success(next === 'OPEN' ? 'Lowongan dibuka' : 'Lowongan ditutup', `"${v.title}" sekarang ${VACANCY_STATUS_LABEL[next].toLowerCase()}.`);
    } catch (err) {
      toast.error('Gagal mengubah status', toApiError(err).message);
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await del.mutateAsync(deleting.id);
      toast.success('Lowongan dihapus', 'Lamaran yang sudah masuk tetap tersimpan.');
      setDeleting(null);
    } catch (err) {
      toast.error('Gagal menghapus', toApiError(err).message);
    }
  };

  const list = jobs.data?.filter((j) => filter === 'ALL' || j.status === filter) ?? [];
  const count = (s: VacancyStatus) => jobs.data?.filter((j) => j.status === s).length ?? 0;

  return (
    <>
      <PageHeader title="Kelola lowongan" description="Buat, ubah, buka/tutup, dan hapus lowongan perusahaan Anda."
        actions={<ButtonLink to="/perusahaan/lowongan/baru" icon={<Plus className="size-4" aria-hidden />}>Pasang lowongan</ButtonLink>} />

      <div role="tablist" aria-label="Filter status lowongan" className="mb-5 flex flex-wrap gap-1">
        {(['ALL', 'OPEN', 'DRAFT', 'CLOSED'] as const).map((s) => (
          <button key={s} type="button" role="tab" aria-selected={filter === s} onClick={() => setFilter(s)}
            className={cn('rounded-full border px-4 py-2 text-sm font-medium transition', filter === s ? 'border-pine-900 bg-pine-900 text-white' : 'border-line bg-white text-muted hover:text-ink')}>
            {s === 'ALL' ? `Semua (${jobs.data?.length ?? 0})` : `${VACANCY_STATUS_LABEL[s]} (${count(s)})`}
          </button>
        ))}
      </div>

      {jobs.isLoading ? <ListSkeleton rows={3} />
        : jobs.error ? <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
        : list.length === 0 ? (
          <EmptyState icon={<Briefcase className="size-6" aria-hidden />} title={filter === 'ALL' ? 'Belum ada lowongan' : `Tidak ada lowongan berstatus ${VACANCY_STATUS_LABEL[filter].toLowerCase()}`}
            description={filter === 'ALL' ? 'Pasang lowongan pertama Anda untuk mulai menerima pelamar.' : undefined}
            action={filter === 'ALL' ? <ButtonLink to="/perusahaan/lowongan/baru">Pasang lowongan</ButtonLink> : undefined} />
        ) : (
          <div className="space-y-3">
            {list.map((v) => (
              <Card key={v.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/perusahaan/lowongan/${v.id}/edit`} className="truncate text-lg font-semibold hover:text-pine-700">{v.title}</Link>
                    <VacancyStatusBadge status={v.status} />
                    {v.status === 'OPEN' && isDeadlinePassed(v.deadline) && <Badge tone="amber">Lewat batas, tidak tampil</Badge>}
                  </div>
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                    <span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{v.location}</span>
                    <span>{EMPLOYMENT_LABEL[v.employmentType]}</span>
                    {formatSalary(v.salaryMin, v.salaryMax) && <span>{formatSalary(v.salaryMin, v.salaryMax)}</span>}
                    <span>Dibuat {formatDate(v.createdAt)}</span>
                  </p>
                  {v.category && <Badge tone="sand" className="mt-2">{v.category.name}</Badge>}
                </div>
                <div className="flex items-center gap-2">
                  <ButtonLink to={`/perusahaan/pelamar?vacancyId=${v.id}`} variant="secondary" size="sm" icon={<Users className="size-4" aria-hidden />}>Pelamar</ButtonLink>
                  <Dropdown label={`Aksi untuk ${v.title}`} trigger={<span className="flex size-9 items-center justify-center rounded-full border border-line bg-white hover:border-pine-300"><MoreHorizontal className="size-4" aria-hidden /></span>}
                    items={[
                      { type: 'link', label: 'Edit lowongan', to: `/perusahaan/lowongan/${v.id}/edit`, icon: <Pencil className="size-4" /> },
                      ...(v.status === 'OPEN' ? [{ type: 'link' as const, label: 'Lihat halaman publik', to: `/lowongan/${v.id}`, icon: <Eye className="size-4" /> }] : []),
                      { type: 'action', label: v.status === 'OPEN' ? 'Tutup lowongan' : 'Buka lowongan', onSelect: () => toggle(v), icon: v.status === 'OPEN' ? <EyeOff className="size-4" /> : <Eye className="size-4" /> },
                      { type: 'divider' },
                      { type: 'action', label: 'Hapus', onSelect: () => setDeleting(v), icon: <Trash2 className="size-4" />, danger: true },
                    ]} />
                </div>
              </Card>
            ))}
          </div>
        )}
      <ConfirmDialog open={Boolean(deleting)} danger title="Hapus lowongan?" confirmLabel="Hapus lowongan" loading={del.isPending} onConfirm={confirmDelete} onClose={() => setDeleting(null)}
        description={`"${deleting?.title}" akan dihapus dan tidak tampil lagi untuk publik. Lamaran yang sudah masuk tetap dapat Anda lihat.`} />
    </>
  );
}
