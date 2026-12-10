import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export function Spinner({ className, label = 'Memuat…' }: { className?: string; label?: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2 text-sm text-muted">
      <Loader2 className={cn('size-5 animate-spin text-pine-500', className)} aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-lg bg-stone-200/70', className)} />;
}

export function PageLoader({ label = 'Memuat data…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-sm text-muted">
      <Loader2 className="size-7 animate-spin text-pine-500" aria-hidden />
      {label}
    </div>
  );
}

/** Kerangka daftar kartu saat data dimuat. */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Memuat">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-card border border-line/80 bg-white p-5">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="mt-3 h-3 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}
