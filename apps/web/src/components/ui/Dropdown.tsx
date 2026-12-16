import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from './cn';

export type DropdownItem =
  | { type: 'link'; label: string; to: string; icon?: ReactNode }
  | { type: 'action'; label: string; onSelect: () => void; icon?: ReactNode; danger?: boolean }
  | { type: 'label'; label: string; sublabel?: string }
  | { type: 'divider' };

/** Menu dropdown aksesibel (tombol aria-expanded, navigasi panah, Esc, klik di luar menutup). */
export function Dropdown({ trigger, items, align = 'right', label }: { trigger: ReactNode; items: DropdownItem[]; align?: 'left' | 'right'; label: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => {
      const els = [...(root.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
      const i = els.indexOf(document.activeElement as HTMLElement);
      if (e.key === 'Escape') { setOpen(false); root.current?.querySelector<HTMLElement>('button')?.focus(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); els[(i + 1) % els.length]?.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); els[(i - 1 + els.length) % els.length]?.focus(); }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const itemClass = 'flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition hover:bg-pine-50 focus:bg-pine-50 focus:outline-none';

  return (
    <div ref={root} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={menuId} aria-label={label} onClick={() => setOpen((o) => !o)} className="rounded-full focus-visible:shadow-ring">
        {trigger}
      </button>
      {open && (
        <div id={menuId} role="menu" className={cn('absolute z-40 mt-2 w-60 animate-slide-up rounded-2xl border border-line bg-white p-1.5 text-ink shadow-lift', align === 'right' ? 'right-0' : 'left-0')}>
          {items.map((it, i) => {
            if (it.type === 'divider') return <div key={i} className="my-1 h-px bg-line" role="separator" />;
            if (it.type === 'label') return (
              <div key={i} className="px-3 py-2">
                <p className="truncate text-sm font-semibold">{it.label}</p>
                {it.sublabel && <p className="text-xs text-muted wrap-anywhere">{it.sublabel}</p>}
              </div>
            );
            if (it.type === 'link') return (
              <Link key={i} role="menuitem" to={it.to} className={itemClass} onClick={() => setOpen(false)}>{it.icon}{it.label}</Link>
            );
            return (
              <button key={i} type="button" role="menuitem" className={cn(itemClass, it.danger && 'text-rose-600 hover:bg-rose-50 focus:bg-rose-50')} onClick={() => { setOpen(false); it.onSelect(); }}>
                {it.icon}{it.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
