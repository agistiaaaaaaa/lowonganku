import { describe, expect, it } from 'vitest';
import { decodeJwt, isExpired, msUntilExpiry } from './jwt';
import { formatSalary, initials, NEXT_STATUS_OPTIONS } from './format';
import { pageWindow } from '../components/ui/Pagination';
import { safeNext } from '../features/auth/schemas';
import { fakeJwt } from '../test/render';

describe('jwt utils', () => {
  it('membaca klaim dan menghitung kedaluwarsa', () => {
    const now = 1_700_000_000_000;
    const t = fakeJwt({ sub: 'u1', role: 'PENCARI', exp: now / 1000 + 60 });
    expect(decodeJwt(t)?.role).toBe('PENCARI');
    expect(msUntilExpiry(t, now)).toBe(60_000);
    expect(isExpired(t, now)).toBe(false);
    expect(isExpired(t, now + 60_000)).toBe(true);
  });
  it('token rusak -> null', () => {
    expect(decodeJwt('bukan-token')).toBeNull();
  });
});

describe('format', () => {
  it('gaji', () => {
    expect(formatSalary(null, null)).toBeNull();
    expect(formatSalary(4_000_000, 7_000_000)).toMatch(/4.*7/);
    expect(formatSalary(5_000_000, null)).toMatch(/^Mulai/);
    expect(formatSalary(null, 5_000_000)).toMatch(/^Hingga/);
  });
  it('inisial', () => {
    expect(initials('Budi Santoso Putra')).toBe('BS');
    expect(initials('')).toBe('?');
  });
  it('opsi status mencerminkan aturan backend (status final tanpa opsi)', () => {
    expect(NEXT_STATUS_OPTIONS.PENDING).toEqual(['REVIEWED', 'REJECTED']);
    expect(NEXT_STATUS_OPTIONS.REVIEWED).toEqual(['ACCEPTED', 'REJECTED']);
    expect(NEXT_STATUS_OPTIONS.ACCEPTED).toEqual([]);
    expect(NEXT_STATUS_OPTIONS.REJECTED).toEqual([]);
  });
});

describe('pageWindow', () => {
  it('menampilkan semua halaman jika sedikit', () => expect(pageWindow(2, 5)).toEqual([1, 2, 3, 4, 5]));
  it('memakai elipsis jika banyak', () => expect(pageWindow(6, 12)).toEqual([1, '…', 5, 6, 7, '…', 12]));
});

describe('safeNext (anti open-redirect)', () => {
  it.each([
    ['/pencari/lamaran', '/pencari/lamaran'],
    ['//evil.com', null],
    ['https://evil.com', null],
    [String.raw`/\evil.com`, null],
    [null, null],
  ])('%s -> %s', (input, out) => expect(safeNext(input)).toBe(out));
});
