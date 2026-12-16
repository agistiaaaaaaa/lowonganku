/** Zona waktu bisnis: batas lamaran berlaku sampai akhir hari di NTB (WITA). */
const DEFAULT_TIMEZONE = 'Asia/Makassar';

/** Tanggal hari ini (zona waktu bisnis) sebagai tengah malam UTC, sama dengan cara Prisma membaca kolom DATE. */
export function todayDate(now: Date = new Date(), timeZone = process.env.APP_TIMEZONE || DEFAULT_TIMEZONE): Date {
  const ymd = new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  return new Date(`${ymd}T00:00:00.000Z`);
}

/** Lamaran masih diterima PADA tanggal batas; baru dianggap lewat keesokan harinya. */
export function isDeadlinePassed(deadline: string | Date | null | undefined, now: Date = new Date()): boolean {
  return deadline ? new Date(deadline).getTime() < todayDate(now).getTime() : false;
}
