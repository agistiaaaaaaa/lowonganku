import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { Briefcase, Building2, FileText, LayoutDashboard, LogOut, Menu, Search, UserRound, Users, X } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import { UserMenu } from '../../components/navigation/UserMenu';
import { ScrollToTop } from '../../components/common/ScrollToTop';
import { cn } from '../../components/ui/cn';
import { useAuth } from '../../features/auth/AuthContext';
import type { Role } from '../../types/api';

interface NavItem { to: string; label: string; icon: ReactNode; end?: boolean }

const NAV: Record<Role, NavItem[]> = {
  PENCARI: [
    { to: '/pencari', label: 'Ringkasan', icon: <LayoutDashboard className="size-[18px]" />, end: true },
    { to: '/pencari/profil', label: 'Profil Saya', icon: <UserRound className="size-[18px]" /> },
    { to: '/pencari/lowongan', label: 'Cari Lowongan', icon: <Search className="size-[18px]" /> },
    { to: '/pencari/lamaran', label: 'Lamaran Saya', icon: <FileText className="size-[18px]" /> },
  ],
  PERUSAHAAN: [
    { to: '/perusahaan', label: 'Ringkasan', icon: <LayoutDashboard className="size-[18px]" />, end: true },
    { to: '/perusahaan/profil', label: 'Profil Perusahaan', icon: <Building2 className="size-[18px]" /> },
    { to: '/perusahaan/lowongan', label: 'Kelola Lowongan', icon: <Briefcase className="size-[18px]" /> },
    { to: '/perusahaan/pelamar', label: 'Pelamar', icon: <Users className="size-[18px]" /> },
  ],
};

export function DashboardLayout({ role }: { role: Role }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  const nav = (
    <nav aria-label="Navigasi dashboard" className="flex flex-1 flex-col gap-1">
      {NAV[role].map((item) => (
        <NavLink key={item.to} to={item.to} end={item.end}
          className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition',
            isActive ? 'bg-pine-900 text-white shadow-soft' : 'text-muted hover:bg-pine-50 hover:text-pine-900')}>
          {item.icon}{item.label}
        </NavLink>
      ))}
      <div className="mt-auto pt-6">
        <button type="button" onClick={() => logout('manual')} className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-muted transition hover:bg-rose-50 hover:text-rose-700">
          <LogOut className="size-[18px]" aria-hidden />Keluar
        </button>
      </div>
    </nav>
  );

  const roleLabel = role === 'PENCARI' ? 'Pencari kerja' : 'Perusahaan';

  return (
    <div className="min-h-dvh bg-canvas">
      <ScrollToTop />
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line/70 bg-white/70 px-4 py-6 backdrop-blur lg:flex">
        <Logo className="px-2" />
        <p className="mb-4 mt-8 px-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">{roleLabel}</p>
        {nav}
      </aside>

      {/* Drawer seluler */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-pine-950/40" onClick={() => setOpen(false)} aria-hidden />
          <aside className="relative flex h-full w-72 max-w-[85vw] animate-slide-up flex-col bg-white px-4 py-6 shadow-lift">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button type="button" onClick={() => setOpen(false)} className="rounded-full p-2 hover:bg-stone-100" aria-label="Tutup menu"><X className="size-5" aria-hidden /></button>
            </div>
            <p className="mb-4 mt-8 px-3.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/80">{roleLabel}</p>
            {nav}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line/70 bg-canvas/85 backdrop-blur-lg">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
            <div className="flex items-center gap-2">
              <button type="button" className="rounded-full p-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
                <Menu className="size-6" aria-hidden />
              </button>
              <span className="lg:hidden"><Logo /></span>
              <p className="hidden text-sm text-muted lg:block">Halo, <span className="font-semibold text-ink">{user?.name ?? user?.email}</span> 👋</p>
            </div>
            <UserMenu />
          </div>
        </header>
        <main id="konten" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
