import type { CSSProperties } from 'react';
import { CheckCircle2, Eye, Send } from 'lucide-react';
import scene from '../../assets/hero-melamar.webp';
import { cn } from '../ui/cn';

/** Titik pada gambar asli (piksel 1376 x 768). CSS menghitung posisinya untuk bingkai lebar maupun potongan kanan. */
const at = (x: number, y: number, size = 0) => ({ '--x': x, '--y': y, '--s': size }) as CSSProperties;

const MOTES = [[700, 250], [770, 180], [880, 520], [960, 560], [1040, 360], [1110, 300], [1010, 240], [1180, 440], [820, 610], [1120, 600]] as const;

const STATUS = [
  { label: 'Terkirim', icon: Send, tone: 'text-pine-700' },
  { label: 'Ditinjau', icon: Eye, tone: 'text-sand-500' },
  { label: 'Diterima', icon: CheckCircle2, tone: 'text-emerald-700' },
];

/**
 * Latar hero: pelamar menyerahkan CV ke perekrut (ilustrasi buatan AI).
 * Semua efek ditempatkan dengan koordinat gambar sehingga tetap tepat di ukuran layar apa pun.
 * Gerak hanya memakai transform/opacity dan berhenti bila pengguna memilih prefers-reduced-motion.
 */
export function HeroScene() {
  return (
    <div aria-hidden className="hero-scene pointer-events-none absolute inset-0 overflow-hidden">
      <div className="hero-frame">
        <img src={scene} width={1376} height={768} alt="" fetchPriority="high" className="size-full object-cover object-right" />
        <span className="hero-spot hero-sun" style={at(1196, 205, 620)} />
        <span className="hero-ray" />
        <span className="hero-spot hero-phone" style={at(826, 378, 130)} />
        {MOTES.map(([x, y], i) => (
          <span key={i} className="hero-spot hero-mote" style={{ ...at(x, y, 5 + (i % 3) * 2), animationDelay: `${-i * 1.9}s`, animationDuration: `${11 + (i % 4) * 3}s` }} />
        ))}
        <span className="hero-spot hero-status" style={at(1078, 412)}>
          {STATUS.map(({ label, icon: Icon, tone }, i) => (
            <span key={label} style={{ animationDelay: `${i * 3}s` }}>
              <Icon className={cn('size-4', tone)} strokeWidth={2.2} />{label}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
