import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Skeleton } from '../ui/Loading';
import { cn } from '../ui/cn';

export function StatCard({ label, value, icon, to, loading, tone = 'pine' }: { label: string; value: number | string; icon: ReactNode; to?: string; loading?: boolean; tone?: 'pine' | 'amber' | 'sky' | 'emerald' | 'rose' }) {
  const toneClass = { pine: 'bg-pine-50 text-pine-700', amber: 'bg-amber-50 text-amber-700', sky: 'bg-sky-50 text-sky-700', emerald: 'bg-emerald-50 text-emerald-700', rose: 'bg-rose-50 text-rose-700' }[tone];
  const body = (
    <>
      <span className={cn('flex size-10 items-center justify-center rounded-xl', toneClass)} aria-hidden>{icon}</span>
      <div className="mt-4">
        {loading ? <Skeleton className="h-8 w-12" /> : <p className="font-display text-3xl font-bold">{value}</p>}
        <p className="mt-1 text-sm text-muted">{label}</p>
      </div>
    </>
  );
  const cls = 'block rounded-card border border-line/80 bg-white p-5 shadow-soft';
  return to ? <Link to={to} className={cn(cls, 'transition hover:-translate-y-0.5 hover:border-pine-200')}>{body}</Link> : <div className={cls}>{body}</div>;
}
