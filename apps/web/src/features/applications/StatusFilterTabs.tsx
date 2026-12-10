import type { ApplicationStatus } from '../../types/api';
import { APPLICATION_STATUSES, APPLICATION_STATUS_LABEL } from '../../utils/format';
import { cn } from '../../components/ui/cn';

export function StatusFilterTabs({ value, onChange, counts }: { value: ApplicationStatus | undefined; onChange: (s: ApplicationStatus | undefined) => void; counts?: Partial<Record<ApplicationStatus | 'ALL', number>> }) {
  const opts: (ApplicationStatus | undefined)[] = [undefined, ...APPLICATION_STATUSES];
  return (
    <div role="tablist" aria-label="Filter status" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {opts.map((s) => {
        const active = value === s;
        const count = counts?.[s ?? 'ALL'];
        return (
          <button key={s ?? 'all'} type="button" role="tab" aria-selected={active} onClick={() => onChange(s)}
            className={cn('inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition',
              active ? 'border-pine-900 bg-pine-900 text-white' : 'border-line bg-white text-muted hover:border-pine-200 hover:text-ink')}>
            {s ? APPLICATION_STATUS_LABEL[s] : 'Semua'}
            {typeof count === 'number' && <span className={cn('rounded-full px-1.5 text-xs', active ? 'bg-white/15' : 'bg-stone-100')}>{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
