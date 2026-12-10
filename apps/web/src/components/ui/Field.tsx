import { useId, type ComponentProps, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from './cn';

const control =
  'w-full rounded-field border border-line bg-white px-4 text-sm text-ink placeholder:text-muted/70 transition ' +
  'focus:border-pine-400 focus:shadow-ring focus:outline-none disabled:cursor-not-allowed disabled:bg-stone-50 ' +
  'aria-[invalid=true]:border-rose-400 aria-[invalid=true]:focus:shadow-[0_0_0_4px_rgb(244_63_94/0.15)]';

export function Input({ className, ...rest }: ComponentProps<'input'>) {
  return <input className={cn(control, 'h-11', className)} {...rest} />;
}

export function Textarea({ className, rows = 4, ...rest }: ComponentProps<'textarea'>) {
  return <textarea rows={rows} className={cn(control, 'resize-y py-3 leading-relaxed', className)} {...rest} />;
}

export function Select({ className, children, ...rest }: ComponentProps<'select'>) {
  return (
    <div className="relative">
      <select className={cn(control, 'h-11 appearance-none pr-10', className)} {...rest}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
    </div>
  );
}

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  /** Render prop menerima id & atribut aria agar label/error terhubung secara aksesibel. */
  children: (a11y: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode;
}

export function Field({ label, error, hint, required, className, children }: FieldProps) {
  const id = useId();
  const descId = error || hint ? `${id}-desc` : undefined;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-rose-500" aria-hidden>*</span>}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': descId })}
      {error ? (
        <p id={descId} role="alert" className="text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p id={descId} className="text-xs text-muted">{hint}</p>
      ) : null}
    </div>
  );
}
