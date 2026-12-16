import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronsLeftRight } from 'lucide-react';
import portrait from '../../assets/bidang/administrasi.webp';

const REASONS = [
  { before: 'Fotokopi untuk tiap lamaran', title: 'Isi sekali saja', text: 'Profil dan CV dipakai lagi untuk lamaran berikutnya.' },
  { before: 'Keliling antar berkas', title: 'Fokus lokal', text: 'Lowongan dari perusahaan di Lombok dan sekitarnya.' },
  { before: 'Menunggu tanpa kabar', title: 'Riwayat jelas', text: 'Setiap perubahan status tercatat dan bisa dilihat lagi.' },
  { before: 'Berkas entah di tangan siapa', title: 'Privasi terjaga', text: 'Hanya perusahaan yang Anda lamar yang bisa membukanya.' },
];

const START = 80;
const REST = 38;

/** Perbandingan melamar dengan cara lama dan lewat LowonganKu. Garisnya digeser lewat input range (mouse, sentuh, keyboard). */
export function OldWayCompare() {
  const [x, setX] = useState(REST);
  const stage = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  // Sekali saat pertama terlihat: garis bergerak sendiri sebagai petunjuk bahwa ia bisa digeser.
  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === 'undefined' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const from = performance.now();
      const tick = (now: number) => {
        if (touched.current) return;
        const p = Math.min(1, Math.max(0, (now - from) / 1600));
        setX(START - (START - REST) * (1 - (1 - p) ** 3));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section className="pb-32 pt-16 lg:pb-40 lg:pt-24" aria-labelledby="alasan-title">
      <div className="container-page">
        <div className="grid items-end gap-x-16 gap-y-4 lg:grid-cols-[1.2fr_1fr]">
          <h2 id="alasan-title" className="max-w-md text-balance text-3xl font-bold leading-tight sm:text-4xl">Tinggalkan amplop coklat di rumah</h2>
          <p className="max-w-md leading-relaxed text-muted">Geser untuk melihat bedanya melamar dengan cara lama dan lewat LowonganKu.</p>
        </div>

        <div ref={stage} className="compare mt-8 lg:mt-10" style={{ '--x': `${x}%` } as CSSProperties}>
          <NewWay />
          <OldWay />
          <span aria-hidden className="absolute left-4 top-4 rounded-full bg-[#4a2f17] px-4 py-2 font-display font-semibold leading-tight text-[#fbeedb] transition-opacity sm:left-6 sm:top-6 sm:text-lg" style={{ opacity: x < 24 ? 0 : 1 }}>Cara lama</span>
          <span aria-hidden className="absolute right-4 top-4 rounded-full bg-sand-300 px-4 py-2 font-display font-semibold leading-tight text-pine-950 transition-opacity sm:right-6 sm:top-6 sm:text-lg" style={{ opacity: x > 74 ? 0 : 1 }}>LowonganKu</span>
          <input type="range" min={4} max={96} value={Math.round(x)} aria-label="Geser perbandingan cara lama dan LowonganKu" aria-valuetext={`${Math.round(x)} persen cara lama`}
            onPointerDown={() => { touched.current = true; }} onChange={(e) => { touched.current = true; setX(Number(e.target.value)); }} />
          <span aria-hidden className="compare-line"><span><ChevronsLeftRight className="size-6" strokeWidth={1.75} /></span></span>
        </div>

        <dl className="mt-9 grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4 lg:gap-x-8">
          {REASONS.map((r) => (
            <div key={r.title}>
              <dt>
                <s className="mb-2 block text-sm leading-snug text-[#7d5f3c] decoration-[#7d5f3c]/60"><span className="sr-only">Dulu: </span>{r.before}</s>
                <span className="font-display text-lg font-semibold leading-tight sm:text-xl">{r.title}</span>
              </dt>
              <dd className="mt-1.5 leading-relaxed text-muted">{r.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function NewWay() {
  return (
    <svg viewBox="0 0 1100 500" preserveAspectRatio="xMidYMid slice" aria-hidden className="compare-new">
      <defs><clipPath id="cmp-avatar"><path d="M448 206v-46a32 32 0 0 1 64 0v46a8 8 0 0 1-8 8H456a8 8 0 0 1-8-8Z" /></clipPath></defs>
      <rect width="1100" height="500" fill="#0f3d3a" /><path d="M640 500V255a190 190 0 0 1 380 0V500Z" fill="#14493f" />
      <rect x="420" y="96" width="360" height="330" rx="24" fill="#fff" />
      <g clipPath="url(#cmp-avatar)"><rect x="448" y="120" width="64" height="100" fill="#133f38" /><image href={portrait} x="434" y="124" width="92" height="117" /></g>
      <g fill="#13201e">
        <text x="532" y="162" className="font-display" fontSize="25" fontWeight="700" letterSpacing="-.5">Profil saya</text>
        <text x="532" y="188" fontSize="16" fill="#5b6765">Lengkap, siap dipakai</text>
      </g>
      <rect x="448" y="236" width="304" height="8" rx="4" fill="#d9a94f" />
      {['Pendidikan', 'Keahlian', 'CV dalam PDF'].map((t, i) => (
        <g key={t} transform={`translate(0 ${i * 46})`}>
          <text x="448" y="286" fontSize="18" fontWeight="500" fill="#13201e">{t}</text>
          <circle cx="738" cy="280" r="13" fill="#0f3d3a" /><path d="m732 280 4.5 4.5 8-9" fill="none" stroke="#e8c37e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          {i < 2 && <path d="M448 303H752" stroke="#e7e3da" />}
        </g>
      ))}
      <g className="compare-send" fill="none" stroke="#e8c37e" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round"><path d="M780 180C830 180 830 130 876 130" /><path d="M780 260H876" /><path d="M780 340C830 340 830 390 876 390" /></g>
      {['Perusahaan A', 'Perusahaan B', 'Perusahaan C'].map((t, i) => (
        <g key={t} transform={`translate(876 ${102 + i * 130})`}>
          <rect width="184" height="56" rx="28" fill="#fff" /><circle cx="30" cy="28" r="17" fill={['#e8c37e', '#b0d3ca', '#ecdfc4'][i]} />
          <text x="58" y="34" fontSize="17" fontWeight="600" fill="#13201e">{t}</text>
        </g>
      ))}
    </svg>
  );
}

interface Placed { x: number; y: number; r: number }
const place = ({ x, y, r }: Placed) => `translate(${x} ${y}) rotate(${r})`;

function Envelope({ label, ...at }: Placed & { label: string }) {
  return (
    <g className="compare-paper" transform={place(at)}>
      <rect width="300" height="210" rx="4" fill="url(#cmp-kraft)" /><path d="M0 4 150 92 300 4V0H0Z" fill="#c89351" /><path d="M0 4 150 92 300 4" fill="none" stroke="#a87436" strokeWidth="1.5" />
      <circle cx="150" cy="84" r="9" fill="#8c2f22" /><circle cx="150" cy="118" r="9" fill="#8c2f22" /><path d="M150 84c16 8 16 26 0 34s-16-26 0-34" fill="none" stroke="#f3e6d0" strokeWidth="2" />
      <text x="26" y="170" style={{ fontFamily: "'Segoe Script','Bradley Hand',cursive" }} fontSize="19" fill="#4a2f17">{label}</text>
    </g>
  );
}

function Paper({ title, ...at }: Placed & { title: string }) {
  return (
    <g className="compare-paper" transform={place(at)}>
      <rect width="190" height="250" fill="#fbf8f1" />
      <text x="95" y="36" textAnchor="middle" style={{ fontFamily: 'Georgia,serif' }} fontSize="14" fontWeight="700" fill="#3a352d">{title}</text>
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x="20" y={56 + i * 15} width={[150, 142, 150, 96][i % 4]} height="3.5" fill="#c3bcae" />)}
    </g>
  );
}

/** Pas foto latar merah, syarat lamaran yang lazim di Indonesia. */
function Photo(at: Placed) {
  return (
    <g className="compare-paper" transform={place(at)}>
      <rect width="72" height="96" fill="#fff" /><rect x="4" y="4" width="64" height="88" fill="#b3342a" /><path d="M12 92c0-26 12-32 24-32s24 6 24 32Z" fill="#f5f1e8" /><path d="m36 62 6 10-6 20-6-20Z" fill="#23201c" />
      <ellipse cx="36" cy="40" rx="14" ry="17" fill="#c98a60" /><path d="M21 40c-2-22 32-24 30-1-4-10-22-10-30 1Z" fill="#1d1915" />
    </g>
  );
}

function OldWay() {
  return (
    <svg viewBox="0 0 1100 500" preserveAspectRatio="xMidYMid slice" aria-hidden className="compare-old">
      <defs><linearGradient id="cmp-kraft" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#d6a566" /><stop offset="1" stopColor="#bd8746" /></linearGradient></defs>
      <rect width="1100" height="500" fill="#ead9bf" />
      <g fill="none" stroke="#dcc7a6" strokeWidth="2">{[70, 165, 262, 350, 440].map((y) => <path key={y} d={`M0 ${y}C300 ${y - 12} 700 ${y + 14} 1100 ${y}`} />)}</g>
      <Paper x={70} y={190} r={-11} title="DAFTAR RIWAYAT HIDUP" /><Envelope x={150} y={70} r={7} label="Yth. Bagian HRD" />
      <Paper x={330} y={210} r={6} title="SURAT LAMARAN" /><Envelope x={40} y={320} r={-5} label="Lamaran kerja" />
      <Photo x={292} y={300} r={-9} /><Photo x={340} y={322} r={8} />
      <Envelope x={470} y={60} r={-9} label="Yth. Pimpinan" /><Paper x={640} y={170} r={9} title="FOTOKOPI IJAZAH" /><Envelope x={560} y={300} r={5} label="Lamaran kerja" />
      <Paper x={850} y={90} r={-7} title="SURAT LAMARAN" /><Envelope x={820} y={300} r={-8} label="Yth. Bagian HRD" /><Photo x={770} y={330} r={12} />
    </svg>
  );
}
