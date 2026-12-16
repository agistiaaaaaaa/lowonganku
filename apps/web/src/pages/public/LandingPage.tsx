import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, BadgeCheck, MapPin, Search, ShieldCheck } from 'lucide-react';

import { CategoryDirectory } from '../../features/jobs/CategoryDirectory';
import { NearbyJobs } from '../../features/jobs/NearbyJobs';
import { useLatestJobs } from '../../features/jobs/queries';
import { HeroScene } from '../../components/common/HeroScene';
import { OldWayCompare } from '../../components/common/OldWayCompare';
import { HowItWorks } from '../../components/common/HowItWorks';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Loading';
import { formatSalary } from '../../utils/format';

export function LandingPage() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [lokasi, setLokasi] = useState('');
  const latest = useLatestJobs();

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

      <CategoryDirectory />

      <NearbyJobs />

      <HowItWorks />

      {/* Ajakan untuk perusahaan menyusul di Footer */}
      <OldWayCompare />
    </>
  );
}
