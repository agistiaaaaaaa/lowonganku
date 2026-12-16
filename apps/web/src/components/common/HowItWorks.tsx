import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { ButtonLink } from '../ui/Button';
import { cn } from '../ui/cn';
import { homeFor, useAuth } from '../../features/auth/AuthContext';
import { COMPANY_SCENES, SEEKER_SCENES } from './StepScenes';

type Audience = 'pencari' | 'perusahaan';

const FLOWS = {
  pencari: {
    label: 'Pencari kerja',
    scenes: SEEKER_SCENES,
    steps: [
      { title: 'Buat profil', text: 'Isi pendidikan, keahlian, dan unggah CV. Cukup sekali untuk semua lamaran.' },
      { title: 'Temukan dan lamar', text: 'Saring lowongan menurut bidang dan lokasi, lalu lamar dengan profil yang sudah tersimpan.' },
      { title: 'Pantau status', text: 'Lihat kapan lamaran ditinjau dan apa keputusannya, tanpa menebak-nebak.' },
    ],
  },
  perusahaan: {
    label: 'Perusahaan',
    scenes: COMPANY_SCENES,
    steps: [
      { title: 'Daftarkan perusahaan', text: 'Perkenalkan usaha Anda supaya pelamar tahu akan bekerja di mana.' },
      { title: 'Pasang lowongan', text: 'Tulis posisi, gaji, dan syaratnya. Simpan sebagai draf atau langsung buka.' },
      { title: 'Pilih pelamar', text: 'Baca profil dan CV pelamar, lalu perbarui statusnya dari satu dashboard.' },
    ],
  },
} as const;

const AUDIENCES: Audience[] = ['pencari', 'perusahaan'];

/**
 * Cara kerja interaktif: pilih peran, pilih langkah, lihat contoh tampilannya.
 * Langkah berganti sendiri hanya saat bagian ini terlihat; berhenti begitu pengguna memilih langkah,
 * menekan jeda, atau memakai prefers-reduced-motion. Waktunya mengikuti animasi garis langkah (CSS).
 */
export function HowItWorks() {
  const { user } = useAuth();
  const [audience, setAudience] = useState<Audience>('pencari');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.35 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const flow = FLOWS[audience];
  const Scene = flow.scenes[step];
  const cta = user
    ? { to: homeFor(user.role), label: 'Buka dashboard' }
    : audience === 'pencari' ? { to: '/daftar', label: 'Buat akun gratis' } : { to: '/daftar?tipe=perusahaan', label: 'Daftarkan perusahaan' };

  return (
    <section id="cara-kerja" className="container-page scroll-mt-12 py-16 lg:scroll-mt-4 lg:py-28" aria-labelledby="cara-title">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <h2 id="cara-title" className="max-w-xl text-balance text-3xl font-bold leading-tight sm:text-4xl">Tiga langkah, dari profil sampai keputusan</h2>
        <div role="group" aria-label="Lihat cara kerja untuk" className="relative grid w-full grid-cols-2 rounded-full bg-sand-100 p-1 ring-1 ring-inset ring-line sm:w-auto">
          <span aria-hidden className={cn('absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-pine-900 transition-transform duration-300 ease-out', audience === 'perusahaan' && 'translate-x-full')} />
          {AUDIENCES.map((a) => (
            <button key={a} type="button" aria-pressed={audience === a} onClick={() => { setAudience(a); setStep(0); }}
              className={cn('relative min-h-11 cursor-pointer rounded-full px-6 font-semibold transition-colors duration-300 focus-visible:shadow-ring focus-visible:outline-none', audience === a ? 'text-white' : 'text-muted hover:text-ink')}>
              {FLOWS[a].label}
            </button>
          ))}
        </div>
      </div>

      <div ref={root} className="mt-8 grid gap-6 lg:mt-12 lg:grid-cols-[1fr_1.3fr] lg:gap-14"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)} onPointerLeave={() => setHover(false)}>
        <div className="order-last flex flex-col justify-between gap-8 lg:order-none">
          <ol>
            {flow.steps.map((s, i) => {
              const active = i === step;
              return (
                <li key={s.title} className="relative border-t border-line">
                  {active && (
                    <span key={`${audience}-${playing}`} aria-hidden
                      className={cn('absolute -top-px left-0 h-0.5 w-full origin-left bg-sand-400', playing && 'step-timer')}
                      style={{ animationPlayState: visible && !hover ? 'running' : 'paused' }}
                      onAnimationEnd={() => setStep((step + 1) % flow.steps.length)} />
                  )}
                  <button type="button" aria-current={active ? 'step' : undefined} onClick={() => { setStep(i); setPlaying(false); }}
                    className="group flex w-full cursor-pointer gap-5 rounded-xl py-3 text-left focus-visible:shadow-ring focus-visible:outline-none lg:py-7">
                    <span className={cn('flex size-11 shrink-0 items-center justify-center rounded-full font-display text-lg font-bold transition-colors duration-300', active ? 'bg-pine-900 text-sand-300' : 'bg-sand-100 text-muted group-hover:bg-sand-200 group-hover:text-ink')}>{i + 1}</span>
                    <span>
                      <span className={cn('block font-display text-xl font-semibold leading-11 transition-colors duration-300 lg:text-2xl lg:leading-11', active ? 'text-ink' : 'text-muted group-hover:text-ink')}>{s.title}</span>
                      <span className={cn('max-w-md leading-relaxed text-muted lg:block lg:min-h-0', active ? 'block min-h-[4.875rem] sm:min-h-0' : 'hidden')}>{s.text}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <ButtonLink to={cta.to} size="lg" className="self-start">{cta.label} <ArrowRight className="size-4" aria-hidden /></ButtonLink>
        </div>

        <div className="step-stage relative isolate flex h-[26.5rem] items-center justify-center overflow-hidden rounded-[2rem] bg-pine-950 px-5 sm:h-[34rem] lg:h-auto lg:min-h-[34rem]" style={{ '--step': step } as CSSProperties}>
          <div aria-hidden className="step-arch"><span className="step-sun" /><Ridge /></div>
          <div aria-hidden key={`${audience}-${step}`} className="relative w-full max-w-[23rem]"><Scene /></div>
          <p className="absolute bottom-5 left-6 text-sm text-pine-200">Contoh tampilan</p>
          <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Jeda pergantian langkah' : 'Putar langkah otomatis'}
            className="absolute bottom-3 right-4 flex size-11 cursor-pointer items-center justify-center rounded-full text-pine-100 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-sand-300">
            {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
          </button>
        </div>
      </div>
    </section>
  );
}

/** Siluet gunung di dalam lengkung, senada dengan jendela di ilustrasi hero. */
function Ridge() {
  return (
    <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[46%] w-full">
      <path d="M0 110 60 84 118 60 172 14 190 22 208 16 262 66 330 92 400 118V200H0Z" fill="#1c4a43" />
      <path d="M0 150C70 118 120 140 190 126S320 108 400 146V200H0Z" fill="#123430" />
    </svg>
  );
}
