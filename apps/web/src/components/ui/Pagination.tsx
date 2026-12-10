import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from './cn';

/** Daftar nomor halaman dengan elipsis, mis. 1 … 4 5 6 … 12 */
export function pageWindow(page: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, page - 1, page, page + 1].filter((p) => p >= 1 && p <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

export function Pagination({ page, totalPages, onChange, className }: { page: number; totalPages: number; onChange: (page: number) => void; className?: string }) {
  if (totalPages <= 1) return null;
  const btn = 'inline-flex size-10 items-center justify-center rounded-full text-sm font-medium transition disabled:opacity-40 disabled:pointer-events-none';
  return (
    <nav aria-label="Navigasi halaman" className={cn('flex items-center justify-center gap-1', className)}>
      <button type="button" className={cn(btn, 'hover:bg-pine-50')} onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Halaman sebelumnya">
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      {pageWindow(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`e${i}`} className="px-1 text-muted" aria-hidden>…</span>
        ) : (
          <button key={p} type="button" onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined} aria-label={`Halaman ${p}`}
            className={cn(btn, p === page ? 'bg-pine-900 text-white' : 'hover:bg-pine-50')}>
            {p}
          </button>
        ),
      )}
      <button type="button" className={cn(btn, 'hover:bg-pine-50')} onClick={() => onChange(page + 1)} disabled={page >= totalPages} aria-label="Halaman berikutnya">
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
