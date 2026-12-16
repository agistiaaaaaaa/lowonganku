import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { Logo } from '../common/Logo';
import { ButtonLink } from '../ui/Button';
import { homeFor, useAuth } from '../../features/auth/AuthContext';
import { useCategories } from '../../features/jobs/queries';

function FooterLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <li>
      <Link to={to} className="group inline-flex min-h-11 items-center py-1 leading-snug text-pine-100 transition-colors hover:text-white sm:min-h-9">
        <span className="bg-linear-to-r from-sand-300 to-sand-300 bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]">{children}</span>
      </Link>
    </li>
  );
}

function Column({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <nav aria-label={title} className={className}>
      <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
      {children}
    </nav>
  );
}

/** Ajakan untuk perusahaan; menumpang di tepi atas footer, hanya di beranda. */
function CompanyInvite() {
  const { user } = useAuth();
  return (
    <section aria-labelledby="ajakan-title" className="container-page relative -top-16 -mb-4 lg:-top-20">
      <div className="invite relative isolate grid overflow-hidden rounded-[2rem] bg-linear-to-br from-[#f0d296] to-sand-400 px-6 py-12 text-pine-950 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] sm:px-12 lg:px-16 lg:py-16">
        <span aria-hidden className="invite-arches"><span /><span /><span /><i /></span>
        <div className="relative max-w-xl">
          <h2 id="ajakan-title" className="text-balance text-3xl font-bold leading-tight text-pine-950 sm:text-4xl">Sedang mencari orang untuk tim Anda?</h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-pine-900">Pasang lowongan, baca CV pelamar, dan beri keputusan dari satu dashboard.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {user?.role === 'PERUSAHAAN' ? (
              <ButtonLink to={homeFor(user.role)} size="lg">Buka dashboard perusahaan <ArrowRight className="size-4" aria-hidden /></ButtonLink>
            ) : (
              <>
                <ButtonLink to="/daftar?tipe=perusahaan" size="lg">Daftarkan perusahaan <ArrowRight className="size-4" aria-hidden /></ButtonLink>
                <ButtonLink to="/masuk?tipe=perusahaan" variant="ghost" size="lg" className="text-pine-950! hover:bg-pine-950/10!">Masuk sebagai perusahaan</ButtonLink>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  const { user } = useAuth();
  const home = useLocation().pathname === '/';
  const categories = useCategories().data ?? [];
  const toTop = () => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  return (
    <footer className={home ? 'mt-16 bg-pine-950 text-pine-100 lg:mt-20' : 'mt-24 bg-pine-950 text-pine-100'}>
      {home && <CompanyInvite />}
      <div className={`container-page grid grid-cols-2 gap-x-8 gap-y-12 pb-16 lg:grid-cols-[1.5fr_1.5fr_1fr_1fr] ${home ? '' : 'pt-16'}`}>
        <div className="col-span-2 lg:col-span-1">
          <Logo inverse />
          <p className="mt-5 max-w-xs leading-relaxed text-pine-200">Mempertemukan pencari kerja dengan perusahaan di sekitar mereka.</p>
        </div>
        {categories.length > 0 && (
          <Column title="Bidang" className="col-span-2 lg:col-span-1">
            <ul className="mt-3 grid grid-cols-2 gap-x-8 lg:grid-cols-1">
              {categories.map((c) => <FooterLink key={c.id} to={`/lowongan?kategori=${c.slug}`}>{c.name}</FooterLink>)}
            </ul>
          </Column>
        )}
        <Column title="Pencari kerja">
          <ul className="mt-3">
            <FooterLink to="/lowongan">Cari lowongan</FooterLink>
            <FooterLink to="/#cara-kerja">Cara kerja</FooterLink>
            {!user && <><FooterLink to="/daftar">Buat akun</FooterLink><FooterLink to="/masuk">Masuk</FooterLink></>}
            {user?.role === 'PENCARI' && <FooterLink to={homeFor(user.role)}>Dashboard saya</FooterLink>}
          </ul>
        </Column>
        <Column title="Perusahaan">
          <ul className="mt-3">
            {user?.role === 'PERUSAHAAN'
              ? <FooterLink to={homeFor(user.role)}>Dashboard perusahaan</FooterLink>
              : <><FooterLink to="/daftar?tipe=perusahaan">Daftarkan perusahaan</FooterLink><FooterLink to="/masuk?tipe=perusahaan">Masuk perusahaan</FooterLink></>}
          </ul>
        </Column>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex items-center justify-between gap-6 py-5">
          <p className="text-sm text-pine-200">© {new Date().getFullYear()} LowonganKu. Tugas Praktikum Web Service Microservices, STMIK Lombok.</p>
          <button type="button" onClick={toTop} aria-label="Kembali ke atas" className="group flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-sand-300 transition-colors hover:border-sand-300 hover:bg-sand-300 hover:text-pine-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sand-300">
            <ArrowUp className="size-5 transition-transform group-hover:-translate-y-0.5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>
      </div>
    </footer>
  );
}
