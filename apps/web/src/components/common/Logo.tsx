import { Link } from 'react-router';
import { cn } from '../ui/cn';

/**
 * Simbol LowonganKu: huruf L yang menaungi sosok orang; tubuhnya sekaligus pintu yang terbuka.
 * Jiplakan vektor dari gambar rancangan yang dipilih (Gemini); koordinat = piksel gambar asli.
 * public/favicon.svg memakai path yang sama; ubah keduanya bersamaan.
 */
export function LogoMark({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <svg viewBox="0 0 413 446" className={className} aria-hidden>
      <g fill={inverse ? '#fff' : '#0c3d37'}>
        <path d="M32 0H93V369H413V414A32 32 0 0 1 381 446H32A32 32 0 0 1 0 414V32A32 32 0 0 1 32 0Z" />
        <path d="M122 0H204.8A78 78 0 0 0 193 88H122Z" />
      </g>
      <g fill="#e5bc6c">
        <path d="M122 118H166A150 150 0 0 1 316 268V369H269V278A101 101 0 0 0 168 177V340H122Z" />
        <circle cx="262.5" cy="52.5" r="52.5" />
      </g>
    </svg>
  );
}

export function Logo({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <Link to="/" className={cn('inline-flex shrink-0 items-center gap-2.5 rounded-lg', className)} aria-label="LowonganKu, ke beranda">
      <LogoMark inverse={inverse} className="h-9 w-auto" />
      <span className={cn('font-display text-[1.375rem] font-bold leading-none tracking-[-0.03em]', inverse ? 'text-white' : 'text-pine-950')}>
        Lowongan<span className={inverse ? 'text-sand-300' : 'text-sand-500'}>Ku</span>
      </span>
    </Link>
  );
}
