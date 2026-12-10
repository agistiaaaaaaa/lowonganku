import type { ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Logo } from '../../components/common/Logo';

export function AuthShell({ title, subtitle, children, aside }: { title: string; subtitle: ReactNode; children: ReactNode; aside: { heading: string; points: string[] } }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="relative hidden overflow-hidden bg-pine-950 p-12 lg:flex lg:flex-col">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_20%_10%,rgb(232_195_126/0.22),transparent_70%),radial-gradient(50%_50%_at_90%_90%,rgb(58_120_105/0.35),transparent_70%)]" />
        <Logo inverse className="relative" />
        <div className="relative mt-auto max-w-md">
          <h2 className="text-balance text-3xl font-bold leading-tight text-white">{aside.heading}</h2>
          <ul className="mt-8 space-y-4">
            {aside.points.map((p) => (
              <li key={p} className="flex gap-3 text-pine-100/85"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sand-300" aria-hidden />{p}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Logo className="lg:hidden" />
        <main id="konten" className="mx-auto my-auto w-full max-w-md py-10">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Pemilih jenis akun. Ini hanya menentukan ENDPOINT; role sebenarnya berasal dari token server. */
export function AccountTypeTabs({ value, onChange }: { value: 'pencari' | 'perusahaan'; onChange: (v: 'pencari' | 'perusahaan') => void }) {
  return (
    <div role="tablist" aria-label="Jenis akun" className="grid grid-cols-2 gap-1 rounded-full bg-stone-100 p-1">
      {(['pencari', 'perusahaan'] as const).map((t) => (
        <button key={t} type="button" role="tab" aria-selected={value === t} onClick={() => onChange(t)}
          className={`rounded-full py-2.5 text-sm font-semibold transition ${value === t ? 'bg-white text-pine-900 shadow-soft' : 'text-muted hover:text-ink'}`}>
          {t === 'pencari' ? 'Pencari kerja' : 'Perusahaan'}
        </button>
      ))}
    </div>
  );
}
