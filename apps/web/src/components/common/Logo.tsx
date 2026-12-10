import { Link } from 'react-router';
import { cn } from '../ui/cn';

export function Logo({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <Link to="/" className={cn('group inline-flex items-center gap-2.5', className)} aria-label="LowonganKu, ke beranda">
      <span className={cn('flex size-9 items-center justify-center rounded-xl transition group-hover:rotate-[-4deg]', inverse ? 'bg-sand-300' : 'bg-pine-900')}>
        <svg viewBox="0 0 32 32" className="size-6" aria-hidden>
          <path d="M10 9v14h12" stroke={inverse ? '#0f3d3a' : '#e8c37e'} strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="21" cy="11" r="2.4" fill={inverse ? '#0f3d3a' : '#e8c37e'} />
        </svg>
      </span>
      <span className={cn('font-display text-lg font-bold tracking-tight', inverse ? 'text-white' : 'text-pine-950')}>
        Lowongan<span className={inverse ? 'text-sand-300' : 'text-pine-500'}>Ku</span>
      </span>
    </Link>
  );
}
