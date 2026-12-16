import type { ComponentProps, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import { Loader2 } from 'lucide-react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'sand';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition-all duration-150 ' +
  'focus-visible:outline-none focus-visible:shadow-ring disabled:pointer-events-none disabled:opacity-55 active:scale-[0.98]';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-pine-900 text-white shadow-soft hover:bg-pine-800',
  secondary: 'bg-pine-50 text-pine-900 hover:bg-pine-100',
  outline: 'border border-line bg-white text-ink hover:border-pine-300 hover:bg-pine-50/50',
  ghost: 'text-muted hover:bg-pine-50 hover:text-pine-900',
  danger: 'bg-rose-600 text-white shadow-soft hover:bg-rose-700',
  sand: 'bg-linear-to-b from-[#f2d79d] to-[#ddb05c] text-pine-950 shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_6px_20px_-8px_rgb(232_195_126/0.5)] hover:brightness-105',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-13 px-7 text-base',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
}

/** Link yang tampil sebagai tombol (navigasi nyata, bukan tombol dekoratif). */
export function ButtonLink({ variant = 'primary', size = 'md', icon, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, typeof className === 'string' ? className : undefined)} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
