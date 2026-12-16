import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Skeleton } from '../../components/ui/Loading';
import { ErrorState } from '../../components/ui/States';
import { cn } from '../../components/ui/cn';
import { EMPLOYMENT_LABEL, formatSalary } from '../../utils/format';
import { CategoryArt } from './CategoryArt';
import { LombokMap } from './LombokMap';
import { OTHER_REGION, REGIONS, regionOf } from './lombok-regions';
import { useJobs } from './queries';

/** Batas maksimum `limit` di API; bila lowongan lebih banyak, jumlah di peta tidak ditampilkan karena tidak lengkap. */
const LIMIT = 100;
const SHOWN = 4;

/** Lowongan per daerah di Lombok: pilih daerah lewat peta atau tombol. */
export function NearbyJobs() {
  const query = useJobs({ page: 1, limit: LIMIT });
  const [picked, setPicked] = useState<string>();

  if (query.data && query.data.data.length === 0) return null;

  const counts = new Map<string, number>();
  for (const j of query.data?.data ?? []) { const r = regionOf(j.location); counts.set(r, (counts.get(r) ?? 0) + 1); }
  const names = [...REGIONS.map((r) => r.name), OTHER_REGION].filter((n) => counts.has(n));
  const busiest = names.reduce((a, b) => (counts.get(b)! > (counts.get(a) ?? 0) ? b : a), names[0]);
  const active = picked && counts.has(picked) ? picked : busiest;
  const jobs = (query.data?.data ?? []).filter((j) => regionOf(j.location) === active);

  return (
    <section className="overflow-hidden bg-[#e9efe9] py-16 lg:py-24" aria-labelledby="dekat-title">
      <div className="container-page grid items-center gap-x-16 gap-y-8 lg:grid-cols-[1.35fr_1fr]">
        <div className="lg:col-start-2">
          <h2 id="dekat-title" className="text-balance text-3xl font-bold leading-tight sm:text-4xl">Cari yang dekat dari rumah</h2>
          <p className="mt-3 max-w-md leading-relaxed text-muted">Pilih daerah di peta untuk melihat siapa yang sedang membuka lowongan di sana.</p>
        </div>
        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <LombokMap counts={counts} active={active} exact={(query.data?.meta.total ?? 0) <= LIMIT} onPick={setPicked} />
        </div>
        <div className="self-start lg:col-start-2 lg:min-h-[29rem]">
          {query.isLoading ? <div className="space-y-4">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
            : query.error ? <ErrorState error={query.error} onRetry={() => query.refetch()} />
            : <>
              <div role="group" aria-label="Pilih daerah" className="flex flex-wrap gap-x-6 gap-y-1">
                {names.map((n) => (
                  <button key={n} type="button" aria-pressed={n === active} onClick={() => setPicked(n)}
                    className={cn('min-h-11 cursor-pointer border-b-2 transition-colors focus-visible:shadow-ring focus-visible:outline-none', n === active ? 'border-sand-400 font-semibold text-ink' : 'border-transparent font-medium text-muted hover:text-ink')}>
                    {n}
                  </button>
                ))}
              </div>
              <ul key={active} className="mt-3 border-b border-[#cfdad4]">
                {jobs.slice(0, SHOWN).map((j, i) => (
                  <li key={j.id} className="animate-slide-up border-t border-[#cfdad4]" style={{ animationDelay: `${i * 60}ms` }}>
                    <Link to={`/lowongan/${j.id}`} className="group flex items-center gap-4 rounded-xl py-3.5 focus-visible:shadow-ring focus-visible:outline-none">
                      <span className="relative block h-16 w-13 shrink-0 overflow-hidden rounded-t-full rounded-b-lg bg-[#133f38] transition-shadow duration-300 group-hover:shadow-[0_0_0_2px_var(--color-sand-400)]"><CategoryArt slug={j.category?.slug ?? ''} small /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-lg font-semibold leading-tight text-ink transition-colors group-hover:text-pine-500">{j.title}</span>
                        <span className="mt-1 block truncate text-sm text-muted">{j.company.name}</span>
                        <span className="block text-sm text-muted">{[formatSalary(j.salary?.min, j.salary?.max), EMPLOYMENT_LABEL[j.employmentType]].filter(Boolean).join(' · ')}</span>
                      </span>
                      <ArrowRight className="size-5 shrink-0 text-sand-500 transition-transform group-hover:translate-x-1" strokeWidth={1.75} aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to="/lowongan" className="group mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg font-semibold text-pine-900 focus-visible:shadow-ring focus-visible:outline-none">
                {jobs.length > SHOWN ? `${jobs.length - SHOWN} lagi di ${active}, lihat semua lowongan` : 'Lihat semua lowongan'}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            </>}
        </div>
      </div>
    </section>
  );
}
