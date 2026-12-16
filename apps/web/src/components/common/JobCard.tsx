import { Link } from 'react-router';
import { Banknote, Clock, MapPin } from 'lucide-react';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import type { VacancyV2Item } from '../../types/api';
import { EMPLOYMENT_LABEL, formatSalary, timeAgo } from '../../utils/format';

/** Kartu lowongan dari kontrak v2 (GET /api/v2/lowongan). */
export function JobCard({ job, to }: { job: VacancyV2Item; to: string }) {
  const salary = formatSalary(job.salary?.min, job.salary?.max);
  return (
    <Link to={to} className="group block rounded-card border border-line/80 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-pine-200 hover:shadow-lift focus-visible:shadow-ring sm:p-6">
      <div className="flex items-start gap-4">
        <Avatar name={job.company.name} size="lg" square />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm text-muted">{job.company.name}</p>
          <h3 className="mt-0.5 text-lg font-semibold leading-snug transition group-hover:text-pine-700">{job.title}</h3>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" aria-hidden />{job.location}</span>
            {salary && <span className="inline-flex items-center gap-1.5"><Banknote className="size-4" aria-hidden />{salary}</span>}
            <span className="inline-flex items-center gap-1.5"><Clock className="size-4" aria-hidden />{timeAgo(job.createdAt)}</span>
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone="pine">{EMPLOYMENT_LABEL[job.employmentType]}</Badge>
        {job.category && <Badge tone="sand">{job.category.name}</Badge>}
      </div>
    </Link>
  );
}
