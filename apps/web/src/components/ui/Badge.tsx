import type { ReactNode } from 'react';
import { cn } from './cn';
import type { ApplicationStatus, VacancyStatus } from '../../types/api';
import { APPLICATION_STATUS_LABEL, VACANCY_STATUS_LABEL } from '../../utils/format';

export type BadgeTone = 'neutral' | 'pine' | 'sand' | 'amber' | 'sky' | 'emerald' | 'rose';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-stone-100 text-stone-700 ring-stone-200',
  pine: 'bg-pine-50 text-pine-800 ring-pine-100',
  sand: 'bg-sand-100 text-sand-500 ring-sand-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  sky: 'bg-sky-50 text-sky-800 ring-sky-200',
  emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200',
};

export function Badge({ tone = 'neutral', children, className, dot }: { tone?: BadgeTone; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', tones[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

const APP_TONE: Record<ApplicationStatus, BadgeTone> = { PENDING: 'amber', REVIEWED: 'sky', ACCEPTED: 'emerald', REJECTED: 'rose' };
export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={APP_TONE[status]} dot>{APPLICATION_STATUS_LABEL[status]}</Badge>;
}

const VAC_TONE: Record<VacancyStatus | 'DELETED', BadgeTone> = { DRAFT: 'neutral', OPEN: 'emerald', CLOSED: 'rose', DELETED: 'rose' };
export function VacancyStatusBadge({ status }: { status: VacancyStatus | 'DELETED' }) {
  return <Badge tone={VAC_TONE[status]} dot>{VACANCY_STATUS_LABEL[status]}</Badge>;
}
