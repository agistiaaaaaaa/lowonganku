import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { CategoryArt } from './CategoryArt';
import { useCategories, useJobs } from './queries';

/** Batas maksimum `limit` di API. Jumlah per bidang hanya ditampilkan bila satu halaman ini memuat semua lowongan. */
const COUNT_LIMIT = 100;

/**
 * Bidang pekerjaan sebagai deretan jendela lengkung. Di layar lebar, jendela yang disorot (atau difokus) melebar,
 * menerangi potretnya, dan menampilkan lowongan aslinya; di layar kecil semua jendela terbuka dan digeser ke samping.
 */
export function CategoryDirectory() {
  const categories = useCategories();
  const all = useJobs({ page: 1, limit: COUNT_LIMIT }).data;
  const exact = all && all.meta.total <= COUNT_LIMIT;
  const [picked, setPicked] = useState<string>();

  const items = (categories.data ?? []).map((c) => ({ ...c, jobs: exact ? all.data.filter((j) => j.category?.slug === c.slug) : undefined }));
  // Awalnya terbuka: bidang dengan lowongan terbanyak.
  const busiest = items.reduce((a, b) => ((b.jobs?.length ?? 0) > (a?.jobs?.length ?? 0) ? b : a), items[0]);
  const active = picked ?? busiest?.id;

  return (
    <section className="py-20 lg:py-28" aria-labelledby="kategori-title">
      <div className="container-page flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div>
          <h2 id="kategori-title" className="text-balance text-3xl font-bold leading-tight sm:text-4xl">Pilih bidang Anda</h2>
          <p className="mt-3 max-w-md leading-relaxed text-muted">Mulai dari keahlian yang Anda punya, lalu lihat siapa yang sedang mencarinya.</p>
        </div>
        <ButtonLink to="/lowongan" variant="outline">Semua bidang <ArrowRight className="size-4" aria-hidden /></ButtonLink>
      </div>

      {categories.isLoading ? (
        <div className="container-page mt-10 flex gap-3 overflow-hidden">{Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-[30rem] min-w-24 flex-1 rounded-t-full rounded-b-2xl" />)}</div>
      ) : categories.error ? (
        <div className="container-page mt-10"><ErrorState error={categories.error} onRetry={() => categories.refetch()} /></div>
      ) : !items.length ? (
        <div className="container-page mt-10"><EmptyState title="Belum ada bidang" /></div>
      ) : (
        <ul className="arcade container-page mt-8 overflow-x-auto lg:mt-12 lg:overflow-visible">
          {items.map((c) => (
            <li key={c.id} data-active={c.id === active} onPointerEnter={(e) => e.pointerType === 'mouse' && setPicked(c.id)}>
              <Link to={`/lowongan?kategori=${c.slug}`} onFocus={() => setPicked(c.id)} className="group block rounded-3xl outline-none">
                <span className="arcade-window">
                  <CategoryArt slug={c.slug} />
                  <span className="arcade-floor">
                    {c.jobs && (
                      <span className="arcade-count" aria-hidden>
                        <span className="font-display text-4xl font-bold leading-none tracking-[-0.03em] text-sand-300">{c.jobs.length}</span>
                        <span className="mt-1.5 text-sm text-pine-200">lowongan</span>
                      </span>
                    )}
                    <span className="arcade-jobs">
                      {c.jobs?.length
                        ? c.jobs.slice(0, 2).map((j) => (
                          <span key={j.id} className="block min-w-0">
                            <span className="block truncate font-semibold leading-snug text-white">{j.title}</span>
                            <span className="block truncate text-sm text-pine-200">{j.company.name}</span>
                          </span>
                        ))
                        : <span className="text-pine-100">{c.jobs ? 'Belum ada lowongan dibuka.' : 'Lihat lowongan di bidang ini.'}</span>}
                    </span>
                  </span>
                </span>
                <span className="mt-4 flex items-start justify-between gap-3 px-1 lg:px-0.5">
                  <span>
                    <span className="block font-display font-semibold leading-tight text-ink lg:max-xl:text-sm lg:max-xl:leading-tight">{c.name}</span>
                    {c.jobs && <span className="arcade-caption mt-1 text-sm text-muted">{c.jobs.length ? `${c.jobs.length} lowongan` : 'Belum ada lowongan'}</span>}
                  </span>
                  <span className="arcade-go" aria-hidden><ArrowRight className="size-5" strokeWidth={1.75} /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
