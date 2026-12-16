import type { ApplicationStatus, EducationLevel, EmploymentType, RequirementType, SkillLevel, VacancyStatus } from '../types/api';

export const EMPLOYMENT_LABEL: Record<EmploymentType, string> = {
  FULL_TIME: 'Penuh waktu',
  PART_TIME: 'Paruh waktu',
  CONTRACT: 'Kontrak',
  INTERNSHIP: 'Magang',
  FREELANCE: 'Freelance',
};

export const VACANCY_STATUS_LABEL: Record<VacancyStatus | 'DELETED', string> = {
  DRAFT: 'Draf',
  OPEN: 'Dibuka',
  CLOSED: 'Ditutup',
  DELETED: 'Dihapus',
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  PENDING: 'Menunggu',
  REVIEWED: 'Ditinjau',
  ACCEPTED: 'Diterima',
  REJECTED: 'Ditolak',
};

export const REQUIREMENT_LABEL: Record<RequirementType, string> = {
  SKILL: 'Keahlian',
  EDUCATION: 'Pendidikan',
  EXPERIENCE: 'Pengalaman',
  OTHER: 'Lainnya',
};

export const SKILL_LEVEL_LABEL: Record<SkillLevel, string> = {
  BEGINNER: 'Pemula',
  INTERMEDIATE: 'Menengah',
  ADVANCED: 'Mahir',
  EXPERT: 'Ahli',
};

export const EDUCATION_LEVELS: EducationLevel[] = ['SMA', 'SMK', 'D3', 'D4', 'S1', 'S2', 'S3'];
export const APPLICATION_STATUSES: ApplicationStatus[] = ['PENDING', 'REVIEWED', 'ACCEPTED', 'REJECTED'];

/**
 * Pilihan status berikutnya yang DITAMPILKAN di UI. Ini cermin dari aturan backend
 * (libs/common ALLOWED_STATUS_TRANSITIONS) hanya untuk menyusun tombol; validasi tetap di server,
 * dan penolakan server (400) ditampilkan apa adanya.
 */
export const NEXT_STATUS_OPTIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  PENDING: ['REVIEWED', 'REJECTED'],
  REVIEWED: ['ACCEPTED', 'REJECTED'],
  ACCEPTED: [],
  REJECTED: [],
};

const rupiah = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });

export function formatSalary(min: number | null | undefined, max: number | null | undefined): string | null {
  const hasMin = typeof min === 'number';
  const hasMax = typeof max === 'number';
  if (!hasMin && !hasMax) return null;
  if (hasMin && hasMax) return min === max ? rupiah.format(min!) : `Rp${compact.format(min!)} – Rp${compact.format(max!)}`;
  return hasMin ? `Mulai ${rupiah.format(min!)}` : `Hingga ${rupiah.format(max!)}`;
}

export function formatDate(iso: string | null | undefined, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!iso) return '–';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '–' : d.toLocaleDateString('id-ID', opts);
}

export function formatDateTime(iso: string | null | undefined) {
  return formatDate(iso, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Tanggal hari ini (YYYY-MM-DD) di zona waktu NTB, sama dengan acuan batas lamaran di backend. */
export function todayYmd(now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Makassar', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Lamaran masih diterima pada tanggal batas; lewat mulai keesokan harinya. */
export function isDeadlinePassed(deadline: string | null | undefined, now = new Date()): boolean {
  return Boolean(deadline) && deadline!.slice(0, 10) < todayYmd(now);
}

/** Pengingat bila batas lamaran tinggal 7 hari atau kurang; selain itu null. */
export function deadlineNotice(deadline: string | null | undefined, now = new Date()): string | null {
  if (!deadline) return null;
  const days = Math.round((Date.parse(deadline.slice(0, 10)) - Date.parse(todayYmd(now))) / 86_400_000);
  if (Number.isNaN(days) || days < 0 || days > 7) return null;
  return days === 0 ? 'Tutup hari ini' : days === 1 ? 'Tutup besok' : `Tutup ${days} hari lagi`;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'baru saja';
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} hari lalu`;
  return formatDate(iso);
}

export function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB`;
}

export function initials(name: string | null | undefined): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase() ?? '').join('') || '?';
}
