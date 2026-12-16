import { Link } from 'react-router';
import { Building2, CalendarDays, ChevronRight, MapPin, UserRound } from 'lucide-react';
import type { Application } from '../../types/api';
import type { ApplicationSummary } from '../../services/applications-api';
import { ApplicationStatusBadge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { Skeleton } from '../../components/ui/Loading';
import { formatDate } from '../../utils/format';

/**
 * Baris lamaran. Data inti (status, tanggal) dari REST; judul lowongan / nama pelamar
 * dari enrichment GraphQL. Jika enrichment gagal, baris tetap tampil dengan keterangan jujur.
 */
export function ApplicationList({ items, enrich, enrichLoading, enrichFailed, view, detailBase }: {
  items: Application[];
  enrich?: Record<string, ApplicationSummary>;
  enrichLoading?: boolean;
  enrichFailed?: boolean;
  view: 'seeker' | 'company';
  detailBase: string;
}) {
  return (
    <ul className="divide-y divide-line/70 overflow-hidden rounded-card border border-line/80 bg-white shadow-soft">
      {items.map((a) => {
        const e = enrich?.[a.id];
        const title = view === 'seeker' ? e?.lowongan?.title : e?.pencari?.fullName;
        const sub = view === 'seeker'
          ? e?.lowongan && <><span className="inline-flex items-center gap-1"><Building2 className="size-3.5" aria-hidden />{e.lowongan.perusahaan.name}</span><span className="inline-flex items-center gap-1"><MapPin className="size-3.5" aria-hidden />{e.lowongan.location}</span></>
          : e && <><span className="inline-flex items-center gap-1"><UserRound className="size-3.5" aria-hidden />{e.pencari?.email}</span>{e.lowongan && <span className="inline-flex items-center gap-1">untuk <span className="font-medium text-ink/80">{e.lowongan.title}</span></span>}</>;
        return (
          <li key={a.id}>
            <Link to={`${detailBase}/${a.id}`} className="flex items-center gap-4 px-4 py-4 transition hover:bg-pine-50/40 sm:px-6">
              <Avatar name={(view === 'seeker' ? e?.lowongan?.perusahaan.name : e?.pencari?.fullName) ?? '?'} size="md" square={view === 'seeker'} />
              <div className="min-w-0 flex-1">
                {enrichLoading && !e ? (
                  <><Skeleton className="h-4 w-48 max-w-full" /><Skeleton className="mt-2 h-3 w-32" /></>
                ) : (
                  <>
                    <p className="line-clamp-2 font-semibold">{title ?? (enrichFailed ? 'Detail tidak dapat dimuat' : 'Lamaran')}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                      {sub}
                      <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" aria-hidden />{formatDate(a.appliedAt)}</span>
                    </p>
                  </>
                )}
              </div>
              <ApplicationStatusBadge status={a.status} />
              <ChevronRight className="hidden size-4 text-muted sm:block" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
