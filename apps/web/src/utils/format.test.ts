import { describe, expect, it } from 'vitest';
import { deadlineNotice } from './format';

describe('deadlineNotice', () => {
  // 20.00 UTC = 04.00 keesokan harinya di NTB (UTC+8)
  const now = new Date('2026-12-16T20:00:00.000Z');
  const on = (d: string) => deadlineNotice(`${d}T00:00:00.000Z`, now);

  it('mengikuti tanggal NTB, bukan UTC', () => {
    expect(on('2026-12-17')).toBe('Tutup hari ini');
    expect(on('2026-12-16')).toBeNull();
  });
  it('hanya mengingatkan dalam 7 hari terakhir', () => {
    expect(on('2026-12-18')).toBe('Tutup besok');
    expect(on('2026-12-24')).toBe('Tutup 7 hari lagi');
    expect(on('2026-12-25')).toBeNull();
    expect(deadlineNotice(null, now)).toBeNull();
  });
});
