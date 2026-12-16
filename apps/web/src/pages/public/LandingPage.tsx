import { useState, type FormEvent, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, BadgeCheck, Bell, Building2, ClipboardList, Code2, FileCheck2, GraduationCap, Hotel, MapPin, Search, ShieldCheck, Sparkles, Store, Truck, UserRoundPlus, Wallet, Zap, type LucideIcon } from 'lucide-react';

/** Ikon per kategori berdasarkan slug dari API; kategori baru memakai ikon umum. */
const CATEGORY_ICON: Record<string, LucideIcon> = {
  administrasi: ClipboardList, 'keuangan-akuntansi': Wallet, 'pariwisata-perhotelan': Hotel,
  pendidikan: GraduationCap, 'penjualan-pemasaran': Store, 'teknologi-informasi': Code2, operasional: Truck,
};
import { useCategories, useJobs } from '../../features/jobs/queries';
import { JobCard } from '../../components/common/JobCard';
import { Button, ButtonLink } from '../../components/ui/Button';
import { ListSkeleton, Skeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { Avatar } from '../../components/ui/Avatar';
import { useAuth, homeFor } from '../../features/auth/AuthContext';
import { EMPLOYMENT_LABEL, formatSalary } from '../../utils/format';

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [lokasi, setLokasi] = useState('');
  const latest = useJobs({ page: 1, limit: 6 });
  const categories = useCategories();

  const search = (e: FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (lokasi.trim()) p.set('lokasi', lokasi.trim());
    navigate(`/lowongan${p.size ? `?${p}` : ''}`);
  };

  const total = latest.data?.meta.total;
  const featured = latest.data?.data.slice(0, 2) ?? [];

  return (
    <>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-40 h-[560px] bg-[radial-gradient(60%_60%_at_70%_30%,rgb(232_195_126/0.28),transparent_70%),radial-gradient(50%_50%_at_10%_10%,rgb(58_120_105/0.18),transparent_70%)]" />
        <div className="container-page relative grid items-center gap-12 pb-16 pt-10 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:pb-24">
          <div className="animate-slide-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-pine-100 bg-white/80 px-3 py-1 text-xs font-semibold text-pine-700 shadow-soft">
              <Sparkles className="size-3.5 text-sand-400" aria-hidden />
              {typeof total === 'number' ? `${total} lowongan aktif saat ini` : 'Bursa kerja lokal'}
            </span>
            <h1 className="text-balance mt-5 text-4xl font-extrabold leading-[1.08] sm:text-5xl lg:text-[3.6rem]">
              Kerja yang tepat, <span className="relative whitespace-nowrap text-pine-700">dekat<svg aria-hidden viewBox="0 0 200 12" className="absolute -bottom-1.5 left-0 w-full" preserveAspectRatio="none"><path d="M2 9C50 3 150 1 198 7" stroke="#e8c37e" strokeWidth="5" fill="none" strokeLinecap="round" /></svg></span> dari rumah.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
              LowonganKu mempertemukan pencari kerja dengan perusahaan lokal. Lamar dalam hitungan menit dan pantau status lamaran Anda secara transparan.
            </p>

            <form onSubmit={search} role="search" aria-label="Cari lowongan" className="mt-8 flex flex-col gap-2 rounded-3xl border border-line bg-white p-2 shadow-lift sm:flex-row sm:rounded-full">
              <label className="flex flex-1 items-center gap-2 px-4">
                <Search className="size-5 shrink-0 text-muted" aria-hidden />
                <span className="sr-only">Kata kunci</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} placeholder="Posisi, mis. kasir" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted/70" />
              </label>
              <div className="hidden w-px bg-line sm:block" aria-hidden />
              <label className="flex flex-1 items-center gap-2 px-4">
                <MapPin className="size-5 shrink-0 text-muted" aria-hidden />
                <span className="sr-only">Lokasi</span>
                <input value={lokasi} onChange={(e) => setLokasi(e.target.value)} maxLength={100} placeholder="Lokasi" className="h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted/70" />
              </label>
              <Button type="submit" size="lg" className="sm:h-12">Cari lowongan</Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5"><BadgeCheck className="size-4 text-pine-500" aria-hidden />Gratis untuk pencari kerja</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-pine-500" aria-hidden />Data Anda hanya untuk perusahaan yang Anda lamar</span>
            </div>
          </div>

          {/* Panel visual berisi lowongan NYATA terbaru */}
          <div className="relative hidden lg:block" aria-label="Lowongan terbaru">
            <div className="absolute -right-6 -top-6 size-40 rounded-[2.5rem] bg-sand-200/70" aria-hidden />
            <div className="absolute -bottom-8 -left-8 size-28 rounded-[2rem] bg-pine-100" aria-hidden />
            <div className="relative space-y-4 rounded-[2rem] bg-pine-950 p-6 shadow-lift">
              <div className="flex items-center justify-between">
                <p className="font-display text-sm font-semibold text-white">Baru dibuka</p>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs text-pine-100"><span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />Langsung dari perusahaan</span>
              </div>
              {latest.isLoading ? (
                [0, 1].map((i) => <div key={i} className="rounded-2xl bg-white p-5"><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-3 h-3 w-3/4" /></div>)
              ) : featured.length ? (
                featured.map((j) => (
                  <Link key={j.id} to={`/lowongan/${j.id}`} className="flex items-center gap-4 rounded-2xl bg-white p-5 transition hover:-translate-y-0.5">
                    <Avatar name={j.company.name} size="lg" square />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{j.title}</p>
                      <p className="truncate text-sm text-muted">{j.company.name} · {j.location}</p>
                      <p className="mt-1 text-xs font-medium text-pine-600">{EMPLOYMENT_LABEL[j.employmentType]}{formatSalary(j.salary?.min, j.salary?.max) ? ` · ${formatSalary(j.salary?.min, j.salary?.max)}` : ''}</p>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="rounded-2xl bg-white/5 p-6 text-sm text-pine-100">Belum ada lowongan dibuka. Jadilah perusahaan pertama yang memasang lowongan.</div>
              )}
              <Link to="/lowongan" className="flex items-center justify-center gap-2 rounded-2xl border border-white/15 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
                Lihat semua lowongan <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* KATEGORI */}
      <section className="container-page py-12" aria-labelledby="kategori-title">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 id="kategori-title" className="text-2xl font-bold sm:text-3xl">Jelajahi kategori</h2>
            <p className="mt-2 text-muted">Pilih bidang yang sesuai dengan minat dan keahlian Anda.</p>
          </div>
        </div>
        {/* Jumlah kolom desktop mengikuti jumlah kategori dari API agar tidak ada item sendirian di baris terakhir. */}
        <div
          className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-[repeat(var(--cat-cols),minmax(0,1fr))] max-sm:[&>*:last-child:nth-child(odd)]:col-span-2"
          style={{ '--cat-cols': Math.min(categories.data?.length || 6, 8) } as CSSProperties}
        >
          {categories.isLoading
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)
            : categories.error
              ? <ErrorState className="col-span-full" error={categories.error} onRetry={() => categories.refetch()} />
              : categories.data?.length === 0
                ? <EmptyState className="col-span-full" title="Belum ada kategori" />
                : categories.data?.map((c) => {
                  const Icon = CATEGORY_ICON[c.slug] ?? Building2;
                  return (
                  <Link key={c.id} to={`/lowongan?kategori=${c.slug}`} className="group flex flex-col justify-between gap-6 rounded-2xl border border-line bg-white p-4 transition hover:-translate-y-0.5 hover:border-pine-200 hover:shadow-soft">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-pine-50 text-pine-700 transition group-hover:bg-pine-900 group-hover:text-sand-300"><Icon className="size-4" aria-hidden /></span>
                    <span className="text-sm font-semibold leading-snug">{c.name}</span>
                  </Link>
                  );
                })}
        </div>
      </section>

      {/* LOWONGAN TERBARU */}
      <section className="container-page py-12" aria-labelledby="terbaru-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="terbaru-title" className="text-2xl font-bold sm:text-3xl">Lowongan terbaru</h2>
            <p className="mt-2 text-muted">Diperbarui langsung dari perusahaan.</p>
          </div>
          <ButtonLink to="/lowongan" variant="outline" size="sm">Lihat semua <ArrowRight className="size-4" aria-hidden /></ButtonLink>
        </div>
        <div className="mt-8">
          {latest.isLoading ? <ListSkeleton rows={2} />
            : latest.error ? <ErrorState error={latest.error} onRetry={() => latest.refetch()} />
            : latest.data?.data.length === 0 ? <EmptyState title="Belum ada lowongan" description="Lowongan yang dibuka perusahaan akan tampil di sini." />
            : <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{latest.data?.data.map((j) => <JobCard key={j.id} job={j} to={`/lowongan/${j.id}`} />)}</div>}
        </div>
      </section>

      {/* CARA KERJA */}
      <section className="container-page py-12" aria-labelledby="cara-title">
        <div className="rounded-[2rem] bg-sand-100 px-6 py-12 sm:px-12">
          <h2 id="cara-title" className="text-center text-2xl font-bold sm:text-3xl">Cara kerja LowonganKu</h2>
          <p className="mx-auto mt-2 max-w-lg text-center text-muted">Tiga langkah sederhana dari mencari hingga diterima.</p>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: <UserRoundPlus className="size-5" />, title: 'Buat profil', text: 'Daftar gratis, lengkapi pendidikan, keahlian, dan tautan CV Anda.' },
              { icon: <Search className="size-5" />, title: 'Temukan & lamar', text: 'Cari lowongan berdasarkan kategori dan lokasi, lalu lamar dengan satu klik.' },
              { icon: <Bell className="size-5" />, title: 'Pantau status', text: 'Lihat perkembangan lamaran: menunggu, ditinjau, diterima, atau ditolak.' },
            ].map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-white p-6 shadow-soft">
                <span className="absolute right-6 top-5 font-display text-5xl font-extrabold text-sand-200" aria-hidden>{i + 1}</span>
                <span className="flex size-11 items-center justify-center rounded-2xl bg-pine-900 text-sand-300" aria-hidden>{s.icon}</span>
                <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* KEUNTUNGAN */}
      <section className="container-page py-12" aria-labelledby="untung-title">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine-500">Untuk pencari kerja</p>
            <h2 id="untung-title" className="mt-2 text-2xl font-bold sm:text-3xl">Melamar kerja tanpa ribet</h2>
            <p className="mt-3 text-muted">Semua yang Anda butuhkan untuk mendapatkan pekerjaan lokal, dalam satu tempat.</p>
            {!user && <ButtonLink to="/daftar" className="mt-6">Buat akun gratis</ButtonLink>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: <MapPin className="size-5" />, title: 'Fokus lokal', text: 'Lowongan dari perusahaan di sekitar Anda, bukan dari kota lain.' },
              { icon: <Zap className="size-5" />, title: 'Lamar cepat', text: 'Profil tersimpan sekali, dipakai untuk setiap lamaran.' },
              { icon: <FileCheck2 className="size-5" />, title: 'Status transparan', text: 'Riwayat perubahan status lamaran tercatat lengkap.' },
              { icon: <ShieldCheck className="size-5" />, title: 'Privasi terjaga', text: 'Profil hanya terlihat oleh perusahaan yang Anda lamar.' },
            ].map((b) => (
              <div key={b.title} className="rounded-3xl border border-line bg-white p-6">
                <span className="flex size-10 items-center justify-center rounded-xl bg-sand-100 text-pine-800" aria-hidden>{b.icon}</span>
                <h3 className="mt-4 font-semibold">{b.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA PERUSAHAAN */}
      <section className="container-page py-12">
        <div className="relative overflow-hidden rounded-[2rem] bg-pine-950 px-6 py-14 text-center sm:px-12">
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_80%_at_50%_0%,rgb(232_195_126/0.25),transparent_70%)]" />
          <div className="relative">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-sand-300">Untuk perusahaan</p>
            <h2 className="text-balance mx-auto mt-3 max-w-2xl text-3xl font-bold text-white sm:text-4xl">Temukan talenta lokal terbaik untuk tim Anda</h2>
            <p className="mx-auto mt-4 max-w-xl text-pine-100/80">Pasang lowongan, kelola pelamar, dan perbarui status lamaran dari satu dashboard.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              {user?.role === 'PERUSAHAAN'
                ? <ButtonLink to={homeFor(user.role)} variant="sand" size="lg">Buka dashboard perusahaan</ButtonLink>
                : <>
                  <ButtonLink to="/daftar?tipe=perusahaan" variant="sand" size="lg">Daftarkan perusahaan</ButtonLink>
                  <ButtonLink to="/masuk?tipe=perusahaan" size="lg" className="border border-white/20 bg-transparent hover:bg-white/10">Masuk sebagai perusahaan</ButtonLink>
                </>}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
