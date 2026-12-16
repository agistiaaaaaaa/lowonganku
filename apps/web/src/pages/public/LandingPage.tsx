import { useState, type FormEvent, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, BadgeCheck, Bell, FileCheck2, MapPin, Search, ShieldCheck, UserRoundPlus, Zap } from 'lucide-react';

import { useCategories, useJobs } from '../../features/jobs/queries';
import { categoryIcon } from '../../features/jobs/category-icon';
import { HeroScene } from '../../components/common/HeroScene';
import { JobCard } from '../../components/common/JobCard';
import { Button, ButtonLink } from '../../components/ui/Button';
import { ListSkeleton, Skeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { useAuth, homeFor } from '../../features/auth/AuthContext';
import { formatSalary } from '../../utils/format';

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

  const featured = latest.data?.data.slice(0, 3) ?? [];

  return (
    <>
      {/* HERO: ilustrasi melamar kerja di kanan (di bawah teks pada layar kecil); lowongan terbaru menjadi bar yang menumpang di tepi bawah. */}
      <section className="relative bg-pine-950">
        <HeroScene />
        <div className="container-page relative pb-[22.5rem] pt-8 sm:pb-[29rem] sm:pt-14 lg:min-h-[41rem] lg:pb-48 lg:pt-24 2xl:min-h-[50rem] 2xl:pt-36">
          <div className="max-w-[34rem] animate-slide-up lg:max-w-[30rem]">
            <h1 className="text-balance text-[2.5rem] font-bold leading-[1.04] -tracking-[0.034em] text-white sm:text-5xl lg:whitespace-nowrap lg:text-hero">
              Kerja yang tepat, <br className="hidden lg:block" />dekat dari rumah.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-pine-100 sm:text-lg">
              Temukan lowongan dari perusahaan lokal, lamar dalam hitungan menit, dan pantau status lamaran Anda.
            </p>

            <form onSubmit={search} role="search" aria-label="Cari lowongan" className="mt-8 flex flex-col gap-1 rounded-3xl bg-white p-2 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.7)] sm:flex-row sm:gap-1 sm:rounded-full">
              <label className="flex flex-1 items-center gap-2.5 px-4 lg:px-3">
                <Search className="size-5 shrink-0 text-pine-600" strokeWidth={1.75} aria-hidden />
                <span className="sr-only">Kata kunci</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={100} placeholder="Posisi kerja" className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted" />
              </label>
              <div className="mx-4 h-px bg-line sm:mx-0 sm:my-2 sm:h-auto sm:w-px" aria-hidden />
              <label className="flex flex-1 items-center gap-2.5 px-4 lg:px-3">
                <MapPin className="size-5 shrink-0 text-pine-600" strokeWidth={1.75} aria-hidden />
                <span className="sr-only">Lokasi</span>
                <input value={lokasi} onChange={(e) => setLokasi(e.target.value)} maxLength={100} placeholder="Lokasi" className="h-12 w-full bg-transparent text-base outline-none placeholder:text-muted" />
              </label>
              <Button type="submit" size="lg" variant="sand" className="sm:h-12 lg:px-5">Cari lowongan</Button>
            </form>

            <div className="mt-6 hidden flex-wrap items-center gap-x-6 gap-y-2 text-sm text-pine-100 sm:flex">
              <span className="inline-flex items-center gap-1.5"><BadgeCheck className="size-4 text-sand-300" aria-hidden />Gratis untuk pencari kerja</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-4 text-sand-300" aria-hidden />Data Anda hanya untuk perusahaan yang Anda lamar</span>
            </div>
          </div>
        </div>
      </section>

      {/* Bar lowongan NYATA terbaru, separuh menumpang di hero */}
      <section className="container-page relative z-10 -mt-8 sm:-mt-16 lg:-mt-20" aria-labelledby="baru-title">
        <div className="overflow-hidden rounded-3xl bg-white shadow-[0_30px_70px_-30px_rgb(10_37_34/0.55)] lg:grid lg:grid-cols-[13rem_1fr]">
          <div className="flex items-center justify-between gap-4 bg-pine-900 px-6 py-4 text-white lg:flex-col lg:items-start lg:justify-between lg:py-7">
            <h2 id="baru-title" className="font-display text-lg font-semibold text-white lg:text-2xl">Baru dibuka</h2>
            <Link to="/lowongan" className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-sand-300 lg:min-h-0">
              Lihat semua <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </div>
          {latest.isLoading ? (
            <div className="grid gap-6 p-7 md:grid-cols-3">{[0, 1, 2].map((i) => <div key={i}><Skeleton className="h-4 w-3/4" /><Skeleton className="mt-3 h-3 w-1/2" /></div>)}</div>
          ) : featured.length ? (
            <ul className="divide-y divide-line md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
              {featured.map((j) => (
                <li key={j.id}>
                  <Link to={`/lowongan/${j.id}`} className="group flex h-full flex-col px-6 py-4 transition-colors hover:bg-sand-50 md:py-6">
                    <p className="truncate text-sm text-muted">{j.company.name}</p>
                    <p className="mt-1 font-display text-lg font-semibold leading-snug text-ink group-hover:text-pine-700">{j.title}</p>
                    <p className="mt-auto pt-2 text-sm text-muted md:pt-4">{j.location}{formatSalary(j.salary?.min, j.salary?.max) && <span className="block font-semibold text-pine-700">{formatSalary(j.salary?.min, j.salary?.max)}</span>}</p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-7 text-muted">{latest.error ? 'Lowongan belum dapat dimuat. Coba lagi sebentar lagi.' : 'Belum ada lowongan dibuka. Jadilah perusahaan pertama yang memasang lowongan.'}</p>
          )}
        </div>
      </section>

      {/* KATEGORI */}
      <section className="container-page pb-12 pt-20" aria-labelledby="kategori-title">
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
                  const Icon = categoryIcon(c.slug);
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
      <section id="cara-kerja" className="container-page scroll-mt-19 py-12" aria-labelledby="cara-title">
        <div className="rounded-[2rem] bg-sand-100 px-6 py-12 sm:px-12">
          <h2 id="cara-title" className="text-center text-2xl font-bold sm:text-3xl">Cara kerja LowonganKu</h2>
          <p className="mx-auto mt-2 max-w-lg text-center text-muted">Tiga langkah sederhana dari mencari hingga diterima.</p>
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: <UserRoundPlus className="size-5" />, title: 'Buat profil', text: 'Daftar gratis, lengkapi pendidikan, keahlian, dan CV Anda.' },
              { icon: <Search className="size-5" />, title: 'Temukan & lamar', text: 'Cari lowongan berdasarkan kategori dan lokasi, lalu lamar dengan satu klik.' },
              { icon: <Bell className="size-5" />, title: 'Pantau status', text: 'Lihat perkembangan lamaran: menunggu, ditinjau, diterima, atau ditolak.' },
            ].map((s, i) => (
              <li key={s.title} className="relative rounded-3xl bg-white p-6 shadow-soft">
                <span className="absolute right-6 top-5 font-display text-5xl font-bold text-sand-200" aria-hidden>{i + 1}</span>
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
