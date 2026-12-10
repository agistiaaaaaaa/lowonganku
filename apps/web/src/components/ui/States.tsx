import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';
import { Button } from './Button';
import { cn } from './cn';
import { toApiError } from '../../services/api-client';

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center rounded-card border border-dashed border-line bg-white/60 px-6 py-12 text-center', className)}>
      <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-pine-50 text-pine-700">{icon ?? <Inbox className="size-6" aria-hidden />}</div>
      <h3 className="text-base font-semibold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'Gagal memuat data', className }: { error: unknown; onRetry?: () => void; title?: string; className?: string }) {
  const e = toApiError(error);
  return (
    <div role="alert" className={cn('flex flex-col items-center justify-center rounded-card border border-rose-200 bg-rose-50/60 px-6 py-10 text-center', className)}>
      <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600"><AlertTriangle className="size-5" aria-hidden /></div>
      <h3 className="text-base font-semibold text-rose-900">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-rose-800/80">{e.message}</p>
      {e.body?.failedServices && (
        <p className="mt-1 text-xs text-rose-700/70">Layanan bermasalah: {e.body.failedServices.map((f) => f.service).join(', ')}</p>
      )}
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-5" onClick={onRetry} icon={<RefreshCw className="size-4" aria-hidden />}>
          Coba lagi
        </Button>
      )}
    </div>
  );
}
