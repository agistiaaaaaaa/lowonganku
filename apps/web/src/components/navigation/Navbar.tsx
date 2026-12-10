import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { Menu, X } from 'lucide-react';
import { Logo } from '../common/Logo';
import { ButtonLink } from '../ui/Button';
import { cn } from '../ui/cn';
import { homeFor, useAuth } from '../../features/auth/AuthContext';
import { UserMenu } from './UserMenu';

const links = [
  { to: '/lowongan', label: 'Cari Lowongan' },
  { to: '/daftar?tipe=perusahaan', label: 'Untuk Perusahaan' },
];

export function Navbar() {
  const { status, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.search]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    cn('rounded-full px-4 py-2 text-sm font-medium transition', isActive ? 'bg-pine-50 text-pine-900' : 'text-muted hover:text-pine-900');

  return (
    <header className={cn('sticky top-0 z-30 transition-all', scrolled || open ? 'border-b border-line/70 bg-canvas/85 backdrop-blur-lg' : 'bg-transparent')}>
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {links.map((l) => <NavLink key={l.to} to={l.to} className={linkClass} end>{l.label}</NavLink>)}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {status === 'authenticated' && user ? (
            <>
              <ButtonLink to={homeFor(user.role)} variant="ghost" size="sm">Dashboard</ButtonLink>
              <UserMenu />
            </>
          ) : status === 'anonymous' ? (
            <>
              <ButtonLink to="/masuk" variant="ghost" size="sm">Masuk</ButtonLink>
              <ButtonLink to="/daftar" size="sm">Daftar gratis</ButtonLink>
            </>
          ) : null}
        </div>
        <button type="button" className="rounded-full p-2 md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? 'Tutup menu' : 'Buka menu'}>
          {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Navigasi seluler" className="container-page animate-slide-up space-y-1 pb-5 md:hidden">
          {links.map((l) => <NavLink key={l.to} to={l.to} className={({ isActive }) => cn('block rounded-xl px-4 py-3 text-sm font-medium', isActive ? 'bg-pine-50 text-pine-900' : 'text-ink')} end>{l.label}</NavLink>)}
          <div className="flex gap-2 pt-3">
            {status === 'authenticated' && user ? (
              <ButtonLink to={homeFor(user.role)} className="flex-1">Buka dashboard</ButtonLink>
            ) : (
              <>
                <ButtonLink to="/masuk" variant="outline" className="flex-1">Masuk</ButtonLink>
                <ButtonLink to="/daftar" className="flex-1">Daftar</ButtonLink>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
