import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { useCategories } from '../../features/jobs/queries';
import { categoryIcon } from '../../features/jobs/category-icon';
import { cn } from '../ui/cn';

const tile = 'group/tile flex h-28 flex-col justify-between rounded-2xl border p-4 font-display text-base font-semibold leading-tight transition-colors duration-200 ' +
  'hover:border-sand-300 hover:bg-sand-300 hover:text-pine-950';

/**
 * Panel kategori selebar layar di navbar desktop. Isi dari GET /kategori; tidak tampil bila daftar tidak tersedia.
 * Panel diposisikan terhadap baris navbar (induk `relative`), jadi elemen di antaranya tidak boleh `relative`.
 */
export function CategoryMenu({ className }: { className: string }) {
  const { data } = useCategories();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.search, location.hash]);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!data?.length) return null;

  return (
    <div ref={root} onBlur={(e) => { if (e.relatedTarget && !root.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <button ref={button} type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)} className={cn(className, 'gap-1.5', open && 'bg-white/10 text-white')}>
        Kategori
        <ChevronDown className={cn('size-3.5 transition-transform duration-200', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <div id={panelId} className="absolute inset-x-0 top-full border-t border-white/10 bg-pine-panel shadow-lift">
          <ul className="container-page grid animate-fade-in grid-cols-4 gap-3 py-8">
            {data.map((c) => {
              const Icon = categoryIcon(c.slug);
              return (
                <li key={c.id}>
                  <Link to={`/lowongan?kategori=${c.slug}`} className={cn(tile, 'border-white/8 bg-white/5 text-white')}>
                    <Icon className="size-5 text-sand-300 transition-colors group-hover/tile:text-pine-950" strokeWidth={1.6} aria-hidden />
                    {c.name}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link to="/lowongan" className={cn(tile, 'border-sand-300/50 text-sand-300')}>
                <ArrowRight className="size-5 transition-transform group-hover/tile:translate-x-1" strokeWidth={1.6} aria-hidden />
                Lihat semua lowongan
              </Link>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
