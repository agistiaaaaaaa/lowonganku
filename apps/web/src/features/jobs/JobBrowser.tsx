import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useCategories, useJobs } from './queries';
import { JobCard } from '../../components/common/JobCard';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/Field';
import { Pagination } from '../../components/ui/Pagination';
import { ListSkeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import type { EmploymentType, VacancyQuery } from '../../types/api';
import { EMPLOYMENT_LABEL } from '../../utils/format';

const PAGE_SIZE = 10;
const TYPES = Object.keys(EMPLOYMENT_LABEL) as EmploymentType[];

/**
 * Pencarian lowongan (GET /api/v2/lowongan). Filter disimpan di URL agar bisa dibagikan
 * dan tombol back browser bekerja. Dipakai di halaman publik dan dashboard pencari.
 */
export function JobBrowser({ detailBase }: { detailBase: string }) {
  const [params, setParams] = useSearchParams();
  const query: VacancyQuery = {
    q: params.get('q') ?? undefined,
    kategori: params.get('kategori') ?? undefined,
    lokasi: params.get('lokasi') ?? undefined,
    tipe: (params.get('tipe') as EmploymentType | null) ?? undefined,
    page: Math.max(1, Number(params.get('page')) || 1),
    limit: PAGE_SIZE,
  };
  const jobs = useJobs(query);
  const categories = useCategories();

  const [q, setQ] = useState(query.q ?? '');
  const [lokasi, setLokasi] = useState(query.lokasi ?? '');
  useEffect(() => { setQ(query.q ?? ''); setLokasi(query.lokasi ?? ''); }, [query.q, query.lokasi]);

  const update = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v); else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update({ q: q.trim() || undefined, lokasi: lokasi.trim() || undefined });
  };

  const activeFilters = ['q', 'kategori', 'lokasi', 'tipe'].filter((k) => params.get(k));
  const meta = jobs.data?.meta;

  return (
    <div>
      <form onSubmit={submit} role="search" aria-label="Cari lowongan" className="rounded-card border border-line/80 bg-white p-3 shadow-soft sm:p-4">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_auto]">
          <label className="relative block">
            <span className="sr-only">Kata kunci</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Posisi atau kata kunci" className="pl-11" maxLength={100} />
          </label>
          <label className="block">
            <span className="sr-only">Lokasi</span>
            <Input value={lokasi} onChange={(e) => setLokasi(e.target.value)} placeholder="Lokasi, mis. Mataram" maxLength={100} />
          </label>
          <Button type="submit" icon={<Search className="size-4" aria-hidden />}>Cari</Button>
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="sr-only">Kategori</span>
            <Select value={query.kategori ?? ''} onChange={(e) => update({ kategori: e.target.value || undefined })} disabled={categories.isLoading}>
              <option value="">Semua kategori</option>
              {categories.data?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </Select>
          </label>
          <label className="block">
            <span className="sr-only">Tipe pekerjaan</span>
            <Select value={query.tipe ?? ''} onChange={(e) => update({ tipe: e.target.value || undefined })}>
              <option value="">Semua tipe pekerjaan</option>
              {TYPES.map((t) => <option key={t} value={t}>{EMPLOYMENT_LABEL[t]}</option>)}
            </Select>
          </label>
        </div>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted" aria-live="polite">
          {meta ? <><span className="font-semibold text-ink">{meta.total}</span> lowongan ditemukan</> : jobs.isLoading ? 'Memuat lowongan…' : null}
        </p>
        {activeFilters.length > 0 && (
          <Button variant="ghost" size="sm" onClick={() => setParams(new URLSearchParams())} icon={<X className="size-4" aria-hidden />}>
            Hapus filter ({activeFilters.length})
          </Button>
        )}
      </div>

      <div className="mt-4">
        {jobs.isLoading ? (
          <ListSkeleton rows={4} />
        ) : jobs.error ? (
          <ErrorState error={jobs.error} onRetry={() => jobs.refetch()} />
        ) : jobs.data && jobs.data.data.length === 0 ? (
          <EmptyState
            icon={<SlidersHorizontal className="size-6" aria-hidden />}
            title="Belum ada lowongan yang cocok"
            description={activeFilters.length ? 'Coba ubah kata kunci atau hapus beberapa filter.' : 'Belum ada lowongan yang dibuka saat ini. Silakan kembali lagi nanti.'}
            action={activeFilters.length ? <Button variant="outline" onClick={() => setParams(new URLSearchParams())}>Hapus semua filter</Button> : undefined}
          />
        ) : (
          <div className={jobs.isFetching ? 'opacity-60 transition' : 'transition'}>
            <div className="grid gap-4 lg:grid-cols-2">
              {jobs.data?.data.map((j) => <JobCard key={j.id} job={j} to={`${detailBase}/${j.id}`} />)}
            </div>
            {meta && (
              <Pagination className="mt-8" page={meta.page} totalPages={meta.totalPages}
                onChange={(p) => { update({ page: String(p) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
