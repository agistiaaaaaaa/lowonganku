import { Link } from 'react-router';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import type { VacancyV2Item } from '../../types/api';
import { EMPLOYMENT_LABEL, deadlineNotice, formatSalary, timeAgo } from '../../utils/format';

/** Kartu lowongan dari kontrak v2 (GET /api/v2/lowongan). Gaji jadi info utama di kaki kartu. */
export function JobCard({ job, to }: { job: VacancyV2Item; to: string }) {
  const salary = formatSalary(job.salary?.min, job.salary?.max);
  const closing = deadlineNotice(job.deadline);
  return (
    <Link to={to} className="group flex h-full flex-col rounded-3xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:border-sand-300 hover:shadow-lift focus-visible:shadow-ring">
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3">
          <Avatar name={job.company.name} size="md" square />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{job.company.name}</p>
            <p className="text-sm text-muted">{timeAgo(job.createdAt)}</p>
          </div>
        </div>
        <h3 className="mt-5 text-xl font-semibold leading-snug transition-colors group-hover:text-pine-700">{job.title}</h3>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-muted"><MapPin className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} aria-hidden />{job.location}</p>
        <p className="mt-4 text-sm text-muted">
          <span className="font-medium text-pine-700">{EMPLOYMENT_LABEL[job.employmentType]}</span>
          {job.category && <> · {job.category.name}</>}
        </p>
        {closing && <p className="mt-2 text-sm font-semibold text-amber-800">{closing}</p>}
      </div>
      <div className="mx-6 flex items-center justify-between gap-3 border-t border-line py-4">
        {salary
          ? <p className="font-display text-lg font-bold tracking-[-0.015em] text-pine-900">{salary}</p>
          : <p className="text-sm text-muted">Gaji tidak dicantumkan</p>}
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-pine-50 text-pine-900 transition-colors duration-300 group-hover:bg-pine-900 group-hover:text-sand-300" aria-hidden>
          <ArrowUpRight className="size-5" strokeWidth={1.75} />
        </span>
      </div>
    </Link>
  );
}
