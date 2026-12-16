import { cn } from './cn';
import { initials } from '../../utils/format';

const sizes = { sm: 'size-8 text-xs', md: 'size-10 text-sm', lg: 'size-14 text-lg', xl: 'size-20 text-2xl' };

/** Avatar inisial. Warna deterministik dari nama agar konsisten. */
export function Avatar({ name, size = 'md', square, className }: { name?: string | null; size?: keyof typeof sizes; square?: boolean; className?: string }) {
  const palette = ['bg-pine-100 text-pine-800', 'bg-sand-200 text-pine-900', 'bg-pine-900 text-sand-300', 'bg-sand-300 text-pine-950', 'bg-pine-700 text-white'];
  const idx = [...(name ?? '')].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  return (
    <span aria-hidden className={cn('inline-flex shrink-0 select-none items-center justify-center font-display font-bold', square ? 'rounded-xl' : 'rounded-full', sizes[size], palette[idx], className)}>
      {initials(name)}
    </span>
  );
}
