import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { Logo } from '../common/Logo';
import { ButtonLink } from '../ui/Button';
import { cn } from '../ui/cn';
import { homeFor, useAuth } from '../../features/auth/AuthContext';
import { useCategories, useJobs } from '../../features/jobs/queries';
import type { Role } from '../../types/api';
import { categoryIcon } from '../../features/jobs/category-icon';
import { CategoryMenu } from './CategoryMenu';
import { UserMenu } from './UserMenu';

/** Tautan ketiga mengikuti siapa yang sedang membuka situs. */
function roleLink(role: Role | undefined) {
  if (role === 'PERUSAHAAN') return { to: '/perusahaan/lowongan/baru', label: 'Pasang Lowongan' };
  if (role === 'PENCARI') return { to: '/pencari/lamaran', label: 'Lamaran Saya' };
  return { to: '/#cara-kerja', label: 'Cara Kerja' };
}

const item = 'inline-flex h-11 items-center whitespace-nowrap rounded-xl px-4 text-[0.9375rem] font-medium text-pine-100 transition-colors hover:bg-white/8 hover:text-white';
const audience = 'flex h-full flex-1 items-center justify-center px-4 text-[0.8125rem] font-medium transition-colors lg:flex-none';

/**
 * Navbar publik dua baris di atas hijau pinus. Baris atas (40px) memisahkan pencari kerja dan perusahaan;
 * -top-10 membuatnya ikut tergulir sehingga hanya baris utama (76px) yang menempel, tanpa menggeser konten.
 */
export function Navbar() {
  const { status, user } = useAuth();
  const categories = useCategories();
  const total = useJobs({ page: 1, limit: 6 }).data?.meta.total;
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const third = roleLink(user?.role);
  const isCompany = user?.role === 'PERUSAHAAN';

  useEffect(() => setOpen(false), [location.pathname, location.search, location.hash]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="sticky -top-10 z-30 bg-pine-950 text-white [&_:focus-visible]:outline-sand-300">
      <div className="h-10 border-b border-white/10">
        <div className="container-page flex h-full items-center justify-between max-lg:px-0">
          {user ? (
            <p className="px-4 text-[0.8125rem] text-pine-200 sm:px-6 lg:px-0">Masuk sebagai <span className="font-medium text-white">{isCompany ? 'perusahaan' : 'pencari kerja'}</span></p>
          ) : (
            <nav aria-label="Jenis pengguna" className="flex h-full max-lg:w-full lg:-ml-4">
              <Link to="/" className={cn(audience, 'bg-white/8 text-white')}>Pencari kerja</Link>
              <Link to="/daftar?tipe=perusahaan" className={cn(audience, 'text-pine-200 hover:text-white')}>Perusahaan</Link>
            </nav>
          )}
          {typeof total === 'number' && (
            <Link to="/lowongan" className="hidden items-center gap-2 text-[0.8125rem] text-pine-200 transition-colors hover:text-white lg:inline-flex">
              <span className="size-1.5 rounded-full bg-sand-300" aria-hidden />{total} lowongan aktif
            </Link>
          )}
        </div>
      </div>

      <div className="relative">
        <div className="container-page flex h-19 items-center justify-between gap-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <Logo inverse className="justify-self-start" />

          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 lg:flex">
            <NavLink to="/lowongan" className={({ isActive }) => cn(item, isActive && 'text-sand-300!')}>Cari Lowongan</NavLink>
            <CategoryMenu className={item} />
            <Link to={third.to} className={item}>{third.label}</Link>
          </nav>

          <div className="hidden items-center gap-2 justify-self-end lg:flex">
            {status === 'authenticated' && user ? (
              <>
                <Link to={homeFor(user.role)} className={item}>Dashboard</Link>
                <UserMenu inverse />
              </>
            ) : status === 'anonymous' ? (
              <>
                <Link to="/masuk" className={item}>Masuk</Link>
                <ButtonLink to="/daftar" variant="sand" className="rounded-xl!">Daftar gratis</ButtonLink>
              </>
            ) : null}
          </div>

          <button type="button" className="-mr-2 flex size-12 items-center justify-center rounded-xl transition-colors hover:bg-white/8 lg:hidden"
            onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Tutup menu' : 'Buka menu'}>
            <span className="relative block h-2.5 w-6" aria-hidden>
              <span className={cn('absolute inset-x-0 h-0.5 rounded-full bg-current transition-all duration-300', open ? 'top-1 rotate-45' : 'top-0')} />
              <span className={cn('absolute right-0 h-0.5 rounded-full bg-current transition-all duration-300', open ? 'top-1 w-6 -rotate-45' : 'top-2 w-4')} />
            </span>
          </button>
        </div>

        {/* Garis emas: muncul setelah navbar lepas dari hero, menandai tepi bawahnya di atas halaman terang. */}
        <div aria-hidden className={cn('absolute inset-x-0 bottom-0 h-px bg-linear-to-r from-transparent via-sand-300/70 to-transparent transition-opacity duration-300', scrolled && !open ? 'opacity-100' : 'opacity-0')} />

        {open && (
          <nav id="mobile-nav" aria-label="Navigasi seluler" className="absolute inset-x-0 top-full max-h-[calc(100dvh-4.75rem)] animate-fade-in overflow-y-auto border-t border-white/10 bg-pine-950 shadow-lift lg:hidden">
            <div className="container-page pb-6 pt-2">
              {[{ to: '/lowongan', label: 'Cari Lowongan' }, third].map((l) => (
                <Link key={l.to} to={l.to} className="flex items-center justify-between border-b border-white/10 py-4 font-display text-xl font-semibold">
                  {l.label}<ArrowRight className="size-5 text-sand-300" strokeWidth={1.6} aria-hidden />
                </Link>
              ))}
              {categories.data && categories.data.length > 0 && (
                <>
                  <p className="pt-5 text-sm text-pine-200">Kategori</p>
                  <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {categories.data.map((c) => {
                      const Icon = categoryIcon(c.slug);
                      return (
                        <li key={c.id} className="max-sm:last:odd:col-span-2">
                          <Link to={`/lowongan?kategori=${c.slug}`} className="flex h-full min-h-14 items-center gap-2.5 rounded-xl bg-white/6 px-3 py-2 text-sm font-medium leading-tight active:bg-white/12">
                            <Icon className="size-4.5 shrink-0 text-sand-300" strokeWidth={1.6} aria-hidden />{c.name}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              <div className="mt-6 flex gap-2.5">
                {status === 'authenticated' && user ? (
                  <ButtonLink to={homeFor(user.role)} variant="sand" className="h-12! flex-1 rounded-xl!">Buka dashboard</ButtonLink>
                ) : (
                  <>
                    <Link to="/masuk" className="flex h-12 flex-1 items-center justify-center rounded-xl border border-white/25 text-sm font-semibold">Masuk</Link>
                    <ButtonLink to="/daftar" variant="sand" className="h-12! flex-1 rounded-xl!">Daftar gratis</ButtonLink>
                  </>
                )}
              </div>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
