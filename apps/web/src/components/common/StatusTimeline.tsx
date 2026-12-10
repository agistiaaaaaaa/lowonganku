import type { StatusHistory } from '../../types/api';
import { ApplicationStatusBadge } from '../ui/Badge';
import { formatDateTime } from '../../utils/format';

/** Riwayat perubahan status lamaran (application_histories). */
export function StatusTimeline({ histories }: { histories: StatusHistory[] }) {
  if (histories.length === 0) return <p className="text-sm text-muted">Belum ada riwayat status.</p>;
  const items = [...histories].reverse();
  return (
    <ol className="relative space-y-6 border-l-2 border-line pl-6">
      {items.map((h, i) => (
        <li key={h.id} className="relative">
          <span className={`absolute -left-[33px] top-0.5 size-4 rounded-full border-4 border-white ${i === 0 ? 'bg-pine-600' : 'bg-stone-300'}`} aria-hidden />
          <div className="flex flex-wrap items-center gap-2">
            <ApplicationStatusBadge status={h.toStatus} />
            <time className="text-xs text-muted" dateTime={h.changedAt}>{formatDateTime(h.changedAt)}</time>
          </div>
          <p className="mt-1.5 text-sm text-ink/80">{h.note || (h.fromStatus ? 'Status diperbarui' : 'Lamaran dikirim')}</p>
          <p className="mt-0.5 text-xs text-muted">oleh {h.changedByRole === 'PERUSAHAAN' ? 'perusahaan' : 'pelamar'}</p>
        </li>
      ))}
    </ol>
  );
}
