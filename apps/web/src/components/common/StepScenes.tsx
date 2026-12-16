import type { CSSProperties, ReactNode } from 'react';
import { Building2, CalendarDays, Check, FileText, GraduationCap, MapPin, Search, Send, Sparkles, UserRound, Wallet } from 'lucide-react';
import { cn } from '../ui/cn';

/** Jeda mulai animasi (detik), dibaca CSS `.step-*`. */
const wait = (s: number) => ({ '--d': `${s}s` }) as CSSProperties;

function Card({ children }: { children: ReactNode }) {
  return <div className="step-in w-full rounded-3xl bg-white p-5 text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.65)] sm:p-6">{children}</div>;
}

function Head({ icon, title, sub, end }: { icon: ReactNode; title: string; sub: string; end?: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-pine-900 text-sand-300">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-lg font-semibold leading-tight">{title}</p>
        <p className="truncate text-sm text-muted">{sub}</p>
      </div>
      {end}
    </div>
  );
}

/** Dua isi di tempat yang sama: `from` berganti menjadi `to` pada detik ke-`at`. */
function Swap({ from, to, at, className }: { from: ReactNode; to: ReactNode; at: number; className?: string }) {
  return (
    <span className={cn('grid shrink-0', className)}>
      <span className="step-out col-start-1 row-start-1 grid" style={wait(at)}>{from}</span>
      <span className="step-in col-start-1 row-start-1 grid" style={wait(at)}>{to}</span>
    </span>
  );
}

function Pill({ tone, children }: { tone: 'grey' | 'sky' | 'green'; children: ReactNode }) {
  const tones = { grey: 'bg-stone-100 text-stone-700', sky: 'bg-sky-50 text-sky-800', green: 'bg-emerald-50 text-emerald-800' };
  return <span className={cn('justify-self-end whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold', tones[tone])}>{children}</span>;
}

function ProfileScene() {
  const rows = [
    { icon: GraduationCap, label: 'Pendidikan', value: 'SMK Akuntansi' },
    { icon: Sparkles, label: 'Keahlian', value: 'Excel, kasir' },
    { icon: FileText, label: 'CV', value: 'cv-saya.pdf' },
  ];
  return (
    <Card>
      <Head icon={<UserRound className="size-5" strokeWidth={1.75} />} title="Profil saya" sub="Cukup diisi sekali" />
      <div className="mt-5 h-2 overflow-hidden rounded-full bg-sand-100"><div className="step-fill h-full rounded-full bg-linear-to-r from-pine-600 to-sand-400" /></div>
      <ul className="mt-3 divide-y divide-line">
        {rows.map(({ icon: Icon, label, value }, i) => (
          <li key={label} className="step-in flex items-center gap-3 py-3" style={wait(0.5 + i * 0.6)}>
            <Icon className="size-5 shrink-0 text-sand-500" strokeWidth={1.6} />
            <span className="flex-1 text-sm text-muted">{label}</span>
            <span className="text-sm font-semibold">{value}</span>
            <Check className="size-4 text-pine-600" strokeWidth={2.5} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function ApplyScene() {
  return (
    <div className="w-full space-y-3">
      <div className="step-in flex h-13 items-center gap-3 rounded-full bg-white pl-5 pr-2 text-ink shadow-lift">
        <Search className="size-5 text-pine-600" strokeWidth={1.75} />
        <span className="flex-1"><span className="step-type inline-block whitespace-nowrap">Staf administrasi</span></span>
      </div>
      <div className="step-in" style={wait(1.5)}>
        <div className="rounded-3xl bg-white p-5 text-ink shadow-[0_30px_60px_-20px_rgb(0_0_0/0.65)] sm:p-6">
          <Head icon={<Building2 className="size-5" strokeWidth={1.75} />} title="Staf Administrasi" sub="Perusahaan di Praya" />
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
            <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" strokeWidth={1.75} />Lombok Tengah</span>
            <span className="inline-flex items-center gap-1.5"><Wallet className="size-4" strokeWidth={1.75} />Rp3 jt – Rp3,8 jt</span>
          </div>
          <Swap at={3} className="mt-5 text-center font-semibold"
            from={<span className="rounded-full bg-pine-900 py-3 text-white">Lamar sekarang</span>}
            to={<span className="flex items-center justify-center gap-2 rounded-full bg-sand-300 py-3 text-pine-950"><Send className="size-4" />Lamaran terkirim</span>} />
        </div>
      </div>
    </div>
  );
}

function StatusScene() {
  const rows = [
    { label: 'Menunggu', text: 'Lamaran sudah diterima sistem' },
    { label: 'Ditinjau', text: 'Perusahaan membuka profil Anda' },
    { label: 'Diterima', text: 'Selamat, Anda lolos' },
  ];
  return (
    <Card>
      <Head icon={<Send className="size-5" strokeWidth={1.75} />} title="Staf Administrasi" sub="Riwayat lamaran" />
      <ol className="mt-5">
        {rows.map((r, i) => (
          <li key={r.label} className="relative flex gap-4 pb-5 last:pb-0">
            {i < 2 && <span className="absolute bottom-0 left-[0.8125rem] top-7 w-0.5 bg-sand-100"><span className="step-grow block h-full bg-sand-400" style={wait(0.8 + i * 1.3)} /></span>}
            <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-sand-100">
              <span className="step-in absolute inset-0 flex items-center justify-center rounded-full bg-pine-900 text-sand-300" style={wait(0.4 + i * 1.3)}><Check className="size-4" strokeWidth={2.5} /></span>
            </span>
            <span className="step-in" style={wait(0.4 + i * 1.3)}>
              <span className="block font-semibold leading-7">{r.label}</span>
              <span className="block text-sm text-muted">{r.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function Fields({ rows }: { rows: { label: string; value: string; icon: ReactNode }[] }) {
  return (
    <div className="mt-5 space-y-2.5">
      {rows.map((r, i) => (
        <div key={r.label} className="flex items-center gap-3 rounded-xl bg-sand-50 px-4 py-3 ring-1 ring-inset ring-line">
          <span className="text-sand-500">{r.icon}</span>
          <span className="flex-1 text-sm text-muted">{r.label}</span>
          <span className="step-in text-sm font-semibold" style={wait(0.5 + i * 0.6)}>{r.value}</span>
        </div>
      ))}
    </div>
  );
}

function CompanyScene() {
  return (
    <Card>
      <Head icon={<Building2 className="size-5" strokeWidth={1.75} />} title="Profil perusahaan" sub="Dilihat oleh calon pelamar" />
      <Fields rows={[
        { label: 'Nama', value: 'Usaha Anda', icon: <Building2 className="size-5" strokeWidth={1.6} /> },
        { label: 'Bidang', value: 'Perhotelan', icon: <Sparkles className="size-5" strokeWidth={1.6} /> },
        { label: 'Kota', value: 'Mataram', icon: <MapPin className="size-5" strokeWidth={1.6} /> },
      ]} />
    </Card>
  );
}

function PostScene() {
  return (
    <Card>
      <Head icon={<FileText className="size-5" strokeWidth={1.75} />} title="Front Office" sub="Lowongan baru"
        end={<Swap at={2.8} from={<Pill tone="grey">Draf</Pill>} to={<Pill tone="green">Dibuka</Pill>} />} />
      <Fields rows={[
        { label: 'Lokasi', value: 'Senggigi', icon: <MapPin className="size-5" strokeWidth={1.6} /> },
        { label: 'Gaji', value: 'Rp3,2 jt – Rp4,2 jt', icon: <Wallet className="size-5" strokeWidth={1.6} /> },
        { label: 'Batas lamaran', value: '30 hari', icon: <CalendarDays className="size-5" strokeWidth={1.6} /> },
      ]} />
    </Card>
  );
}

function ApplicantsScene() {
  const rows = [
    { name: 'Pelamar A', info: 'D3 Perhotelan', to: <Pill tone="green">Diterima</Pill>, from: <Pill tone="sky">Ditinjau</Pill> },
    { name: 'Pelamar B', info: 'SMK Pariwisata', to: <Pill tone="sky">Ditinjau</Pill>, from: <Pill tone="grey">Menunggu</Pill> },
    { name: 'Pelamar C', info: 'S1 Manajemen', to: <Pill tone="sky">Ditinjau</Pill>, from: <Pill tone="grey">Menunggu</Pill> },
  ];
  return (
    <Card>
      <Head icon={<UserRound className="size-5" strokeWidth={1.75} />} title="Pelamar masuk" sub="Front Office" />
      <ul className="mt-4 divide-y divide-line">
        {rows.map((r, i) => (
          <li key={r.name} className="step-in flex items-center gap-3 py-3.5 last:pb-0" style={wait(0.3 + i * 0.25)}>
            <span className="flex size-10 items-center justify-center rounded-full bg-sand-200 text-sm font-bold text-pine-900">{r.name.slice(-1)}</span>
            <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{r.name}</span><span className="block truncate text-sm text-muted">{r.info}</span></span>
            <Swap at={1.8 + i * 0.8} from={r.from} to={r.to} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

export const SEEKER_SCENES = [ProfileScene, ApplyScene, StatusScene];
export const COMPANY_SCENES = [CompanyScene, PostScene, ApplicantsScene];
