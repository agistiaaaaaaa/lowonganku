import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Banknote, Briefcase, CalendarClock, CheckCircle2, ExternalLink, Globe, MapPin, Tag } from 'lucide-react';
import { useJob } from './queries';
import { useAuth } from '../auth/AuthContext';
import { useMyApplicationFor } from '../applications/queries';
import { ApplyModal } from '../applications/ApplyModal';
import { Avatar } from '../../components/ui/Avatar';
import { ApplicationStatusBadge, Badge, VacancyStatusBadge } from '../../components/ui/Badge';
import { Button, ButtonLink } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { PageLoader } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { toApiError } from '../../services/api-client';
import type { RequirementType } from '../../types/api';
import { EMPLOYMENT_LABEL, REQUIREMENT_LABEL, formatDate, formatSalary, isDeadlinePassed, timeAgo } from '../../utils/format';

function safeUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
  } catch {
    return null;
  }
}

export function JobDetail({ id, backTo, backLabel }: { id: string; backTo: string; backLabel: string }) {
  const job = useJob(id);
  const { user, status } = useAuth();
  const location = useLocation();
  const isSeeker = user?.role === 'PENCARI';
  const existing = useMyApplicationFor(id, isSeeker);
  const [applyOpen, setApplyOpen] = useState(false);

  if (job.isLoading) return <PageLoader label="Memuat detail lowongan…" />;
  if (job.error) {
    const e = toApiError(job.error);
    return e.status === 404
      ? <EmptyState title="Lowongan tidak ditemukan" description="Lowongan ini mungkin sudah ditutup atau dihapus oleh perusahaan." action={<ButtonLink to={backTo} variant="outline">{backLabel}</ButtonLink>} />
      : <ErrorState error={job.error} onRetry={() => job.refetch()} />;
  }
  const v = job.data!;
  const salary = formatSalary(v.salaryMin, v.salaryMax);
  const isOwner = user?.role === 'PERUSAHAAN' && user.companyId === v.companyId;
  const expired = isDeadlinePassed(v.deadline);
  const website = safeUrl(v.company.website);
  const grouped = v.requirements.reduce<Record<string, string[]>>((acc, r) => {
    (acc[r.type] ??= []).push(r.description);
    return acc;
  }, {});

  const applyPanel = () => {
    if (v.status !== 'OPEN') return <p className="text-sm text-muted">Lowongan ini sedang tidak menerima lamaran.</p>;
    if (expired && !existing.data && !isOwner) return <p className="text-sm text-muted">Batas lamaran sudah lewat pada {formatDate(v.deadline)}. Lowongan ini tidak lagi menerima lamaran.</p>;
    if (status === 'anonymous') {
      return (
        <>
          <ButtonLink to={`/masuk?next=${encodeURIComponent(location.pathname)}`} className="w-full" size="lg">Masuk untuk melamar</ButtonLink>
          <p className="mt-3 text-center text-sm text-muted">Belum punya akun? <Link to="/daftar" className="font-semibold text-pine-700 hover:underline">Daftar gratis</Link></p>
        </>
      );
    }
    if (isSeeker) {
      if (existing.isLoading) return <Button className="w-full" size="lg" loading disabled>Memeriksa…</Button>;
      if (existing.data) {
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-2xl bg-pine-50 px-4 py-3 text-sm text-pine-900">
              <CheckCircle2 className="size-5 text-pine-600" aria-hidden />
              <span>Anda sudah melamar {timeAgo(existing.data.appliedAt)}.</span>
            </div>
            <div className="flex items-center justify-between text-sm"><span className="text-muted">Status</span><ApplicationStatusBadge status={existing.data.status} /></div>
            <ButtonLink to={`/pencari/lamaran/${existing.data.id}`} variant="outline" className="w-full">Lihat detail lamaran</ButtonLink>
          </div>
        );
      }
      return <Button className="w-full" size="lg" onClick={() => setApplyOpen(true)}>Lamar sekarang</Button>;
    }
    if (isOwner) return <ButtonLink to={`/perusahaan/lowongan/${v.id}/edit`} variant="outline" className="w-full">Edit lowongan ini</ButtonLink>;
    return <p className="text-sm text-muted">Anda masuk sebagai perusahaan. Hanya akun pencari kerja yang dapat melamar.</p>;
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
      <div className="space-y-6">
        <Card>
          <CardBody className="sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <Avatar name={v.company.name} size="xl" square />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-muted">{v.company.name}</p>
                <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">{v.title}</h1>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="pine">{EMPLOYMENT_LABEL[v.employmentType]}</Badge>
                  {v.category && <Badge tone="sand">{v.category.name}</Badge>}
                  {v.status !== 'OPEN' && <VacancyStatusBadge status={v.status} />}
                  {v.status === 'OPEN' && expired && <Badge tone="amber">Lewat batas</Badge>}
                </div>
              </div>
            </div>
            <dl className="mt-6 grid gap-4 border-t border-line/70 pt-6 sm:grid-cols-2">
              <Info icon={<MapPin className="size-4" />} label="Lokasi" value={v.location} />
              <Info icon={<Banknote className="size-4" />} label="Gaji" value={salary ?? 'Tidak dicantumkan'} />
              <Info icon={<CalendarClock className="size-4" />} label="Batas lamaran" value={v.deadline ? formatDate(v.deadline) : 'Tidak ditentukan'} />
              <Info icon={<Briefcase className="size-4" />} label="Diposting" value={timeAgo(v.createdAt)} />
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="sm:p-8">
            <h2 className="text-lg font-semibold">Deskripsi pekerjaan</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-ink/85">{v.description}</p>
            <h2 className="mt-8 text-lg font-semibold">Persyaratan</h2>
            {v.requirements.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Perusahaan belum mencantumkan persyaratan khusus.</p>
            ) : (
              <div className="mt-4 space-y-5">
                {Object.entries(grouped).map(([type, items]) => (
                  <div key={type}>
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-pine-700"><Tag className="size-4" aria-hidden />{REQUIREMENT_LABEL[type as RequirementType]}</h3>
                    <ul className="mt-2 space-y-2">
                      {items.map((d, i) => (
                        <li key={i} className="flex gap-3 text-sm leading-relaxed"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pine-400" aria-hidden />{d}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="space-y-6 lg:sticky lg:top-24">
        <Card><CardBody>{applyPanel()}</CardBody></Card>
        <Card>
          <CardBody>
            <h2 className="text-sm font-semibold uppercase tracking-[0.12em] text-muted">Tentang perusahaan</h2>
            <div className="mt-4 flex items-center gap-3">
              <Avatar name={v.company.name} size="md" square />
              <div className="min-w-0">
                <p className="line-clamp-2 font-semibold">{v.company.name}</p>
                <p className="truncate text-sm text-muted">{[v.company.industry, v.company.city].filter(Boolean).join(' · ') || 'Informasi belum dilengkapi'}</p>
              </div>
            </div>
            {website && (
              <a href={website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1.5 py-2 text-sm font-medium text-pine-700 hover:underline">
                <Globe className="size-4" aria-hidden />Situs perusahaan<ExternalLink className="size-3.5" aria-hidden />
              </a>
            )}
          </CardBody>
        </Card>
      </aside>

      {isSeeker && <ApplyModal open={applyOpen} onClose={() => setApplyOpen(false)} vacancyId={v.id} jobTitle={v.title} />}
    </div>
  );
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-pine-50 text-pine-700" aria-hidden>{icon}</span>
      <div>
        <dt className="text-xs text-muted">{label}</dt>
        <dd className="text-sm font-semibold">{value}</dd>
      </div>
    </div>
  );
}
