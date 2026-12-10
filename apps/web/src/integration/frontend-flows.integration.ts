/**
 * Integrasi frontend ↔ API Gateway SUNGGUHAN (VITE_API_URL, default http://localhost:3100).
 * Memakai modul service yang sama dengan aplikasi (axios client, interceptor Bearer, GraphQL).
 * Jalankan: stack backend aktif, lalu `npm run test:integration -w web`.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { API_URL, ApiError, setUnauthorizedHandler, toApiError } from '../services/api-client';
import { authApi } from '../services/auth-api';
import { jobsApi } from '../services/jobs-api';
import { seekerApi } from '../services/seeker-api';
import { companyApi } from '../services/company-api';
import { applicationsApi, enrichApplications } from '../services/applications-api';
import { tokenStore } from '../utils/token-store';
import type { AuthResponse } from '../types/api';

const run = Date.now().toString(36);
const PASSWORD = `Uji-${run}-Aa1!`;
let seeker: AuthResponse;
let company: AuthResponse;
let otherCompany: AuthResponse;
let vacancyId: string;
let applicationId: string;
let resumeId: string;

const as = (s: AuthResponse) => tokenStore.set({ token: s.accessToken, user: s.user });
const fail = async (p: Promise<unknown>) => { try { await p; } catch (e) { return toApiError(e); } throw new Error('seharusnya gagal'); };

beforeAll(() => {
  expect(API_URL).toBe('http://localhost:3100');
  setUnauthorizedHandler(() => tokenStore.clear());
});

describe('1. Registrasi kedua role', () => {
  it('pencari & perusahaan terdaftar; role ditentukan server', async () => {
    seeker = await authApi.registerSeeker({ email: `pencari.${run}@uji.local`, password: PASSWORD, fullName: 'Uji Pencari' });
    company = await authApi.registerCompany({ email: `hr.${run}@uji.local`, password: PASSWORD, fullName: 'Uji HR', companyName: `PT Uji ${run}`, city: 'Mataram' });
    otherCompany = await authApi.registerCompany({ email: `hr2.${run}@uji.local`, password: PASSWORD, fullName: 'Uji HR2', companyName: `PT Lain ${run}` });
    expect(seeker.user.role).toBe('PENCARI');
    expect(company.user.role).toBe('PERUSAHAAN');
    expect(company.user.companyId).toBeTruthy();
  });
  it('email duplikat ditolak (409)', async () => {
    const e = await fail(authApi.registerSeeker({ email: `pencari.${run}@uji.local`, password: PASSWORD, fullName: 'Dobel' }));
    expect(e.status).toBe(409);
  });
});

describe('2. Login, /auth/me, logout', () => {
  it('login per tipe akun + /auth/me memverifikasi identitas', async () => {
    const s = await authApi.login('pencari', { email: `pencari.${run}@uji.local`, password: PASSWORD });
    as(s);
    const me = await authApi.me();
    expect(me.role).toBe('PENCARI');
    expect(me.sub).toBe(seeker.user.id);
  });
  it('password salah -> 401; akun pencari tidak bisa login di endpoint perusahaan', async () => {
    tokenStore.clear();
    expect((await fail(authApi.login('pencari', { email: `pencari.${run}@uji.local`, password: 'salah-sekali' }))).status).toBe(401);
    expect((await fail(authApi.login('perusahaan', { email: `pencari.${run}@uji.local`, password: PASSWORD }))).status).toBe(401);
  });
  it('token palsu/kedaluwarsa -> 401 dan sesi dibersihkan interceptor', async () => {
    tokenStore.set({ token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.palsu', user: seeker.user });
    expect((await fail(authApi.me())).status).toBe(401);
    expect(tokenStore.get()).toBeNull();
  });
});

describe('3. Profil, pendidikan, keahlian, CV pencari', () => {
  it('melengkapi profil', async () => {
    as(seeker);
    const p = await seekerApi.updateProfile({ phone: '081234567890', city: 'Mataram', summary: 'Lulusan baru, siap bekerja.' });
    expect(p.city).toBe('Mataram');
    await seekerApi.addEducation({ institution: 'STMIK Lombok', level: 'S1', major: 'Teknik Informatika', startYear: 2021, endYear: 2025, gpa: 3.6 });
    await seekerApi.addSkill({ name: 'React', level: 'INTERMEDIATE' });
    const cv = await seekerApi.addResume({ title: 'CV Uji', fileUrl: 'https://example.com/cv.pdf', isPrimary: true });
    resumeId = cv.id;
    const full = await seekerApi.profile();
    expect(full.educations).toHaveLength(1);
    expect(full.skills.map((s) => s.name)).toContain('React');
    expect(full.resumes[0].id).toBe(resumeId);
  });
  it('validasi server dikembalikan sebagai pesan', async () => {
    const e = await fail(seekerApi.addEducation({ institution: '', level: 'S1', startYear: 1800 }));
    expect(e.status).toBe(400);
    expect(e.details.length).toBeGreaterThan(0);
  });
});

describe('4. Perusahaan: profil & kelola lowongan', () => {
  it('update profil perusahaan', async () => {
    as(company);
    const c = await companyApi.update({ description: 'Perusahaan uji integrasi frontend.', city: 'Mataram' });
    expect(c.city).toBe('Mataram');
  });
  it('membuat lowongan dengan persyaratan & kategori, lalu mengedit', async () => {
    const cats = await jobsApi.categories();
    expect(cats.length).toBeGreaterThan(0);
    const v = await jobsApi.create({
      title: `Frontend Developer ${run}`, description: 'Membangun antarmuka web LowonganKu.', location: 'Mataram', employmentType: 'FULL_TIME',
      categoryId: cats[0].id, salaryMin: 4_000_000, salaryMax: 6_000_000, status: 'OPEN',
      requirements: [{ type: 'SKILL', description: 'React & TypeScript' }],
    });
    vacancyId = v.id;
    expect(v.companyId).toBe(company.user.companyId);
    const u = await jobsApi.update(vacancyId, { salaryMax: 7_000_000, requirements: [{ type: 'SKILL', description: 'React' }, { type: 'EDUCATION', description: 'S1 Informatika' }] });
    expect(u.salaryMax).toBe(7_000_000);
    expect(u.requirements).toHaveLength(2);
    expect((await jobsApi.mine()).some((j) => j.id === vacancyId)).toBe(true);
  });
  it('perusahaan lain tidak dapat mengedit (403)', async () => {
    as(otherCompany);
    expect((await fail(jobsApi.update(vacancyId, { title: 'Bajak' }))).status).toBe(403);
  });
  it('gaji min > max ditolak', async () => {
    as(company);
    expect((await fail(jobsApi.create({ title: 'Tidak valid', description: 'deskripsi panjang', location: 'Mataram', employmentType: 'FULL_TIME', salaryMin: 9, salaryMax: 1 }))).status).toBe(400);
  });
});

describe('5. Publik: daftar lowongan v2 & detail', () => {
  it('v2 envelope {data, meta}, pencarian, dan detail tanpa login', async () => {
    tokenStore.clear();
    const list = await jobsApi.list({ q: run, page: 1, limit: 10 });
    expect(list.meta).toMatchObject({ page: 1, limit: 10 });
    const item = list.data.find((j) => j.id === vacancyId)!;
    expect(item.company.name).toBe(`PT Uji ${run}`);
    expect(item.salary).toEqual({ min: 4_000_000, max: 7_000_000, currency: 'IDR' });
    const d = await jobsApi.detail(vacancyId);
    expect(d.requirements).toHaveLength(2);
  });
});

describe('6. Melamar', () => {
  it('perusahaan tidak dapat melamar (403)', async () => {
    as(company);
    expect((await fail(applicationsApi.apply({ vacancyId }))).status).toBe(403);
  });
  it('pencari melamar dengan CV; lamaran ganda ditolak (409)', async () => {
    as(seeker);
    const a = await applicationsApi.apply({ vacancyId, resumeId, coverLetter: 'Saya tertarik dengan posisi ini.' });
    applicationId = a.id;
    expect(a.status).toBe('PENDING');
    expect((await fail(applicationsApi.apply({ vacancyId }))).status).toBe(409);
  });
});

describe('7. Daftar & detail lamaran (komposisi + GraphQL)', () => {
  it('pencari melihat lamarannya + enrichment GraphQL', async () => {
    as(seeker);
    const list = await applicationsApi.list({ vacancyId });
    expect(list.items.map((x) => x.id)).toContain(applicationId);
    const enr = await enrichApplications([applicationId], { lowongan: true });
    expect(enr[applicationId]?.lowongan?.title).toBe(`Frontend Developer ${run}`);
  });
  it('endpoint komposisi /lengkap menggabungkan 3 service', async () => {
    const c = await applicationsApi.composite(applicationId);
    expect(c.application.id).toBe(applicationId);
    expect(c.seeker.name).toBe('Uji Pencari');
    expect(c.seeker.resume?.id).toBe(resumeId);
    expect(c.job.title).toBe(`Frontend Developer ${run}`);
  });
  it('perusahaan lain tidak dapat melihat lamaran ini', async () => {
    as(otherCompany);
    const e = await fail(applicationsApi.composite(applicationId));
    expect([403, 404]).toContain(e.status);
  });
});

describe('8. Perusahaan: pelamar & update status', () => {
  it('melihat pelamar + profil lengkap pelamar', async () => {
    as(company);
    const list = await applicationsApi.list({ vacancyId });
    expect(list.total).toBe(1);
    const enr = await enrichApplications([applicationId], { pencari: true });
    expect(enr[applicationId]?.pencari?.fullName).toBe('Uji Pencari');
    expect((await seekerApi.byId(seeker.user.id)).educations).toHaveLength(1);
  });
  it('transisi valid PENDING→REVIEWED→ACCEPTED dengan catatan', async () => {
    expect((await applicationsApi.updateStatus(applicationId, 'REVIEWED', 'Sedang ditinjau')).status).toBe('REVIEWED');
    expect((await applicationsApi.updateStatus(applicationId, 'ACCEPTED', 'Selamat!')).status).toBe('ACCEPTED');
  });
  it('status final tidak bisa diubah (400); pencari tidak bisa ubah status (403)', async () => {
    expect((await fail(applicationsApi.updateStatus(applicationId, 'REJECTED'))).status).toBe(400);
    as(seeker);
    expect((await fail(applicationsApi.updateStatus(applicationId, 'REJECTED'))).status).toBe(403);
  });
});

describe('9. Pencari melihat riwayat status', () => {
  it('riwayat lengkap dengan catatan perusahaan', async () => {
    as(seeker);
    const c = await applicationsApi.composite(applicationId);
    expect(c.application.status).toBe('ACCEPTED');
    expect(c.application.histories.map((h) => h.toStatus)).toEqual(expect.arrayContaining(['PENDING', 'REVIEWED', 'ACCEPTED']));
    expect(c.application.histories.some((h) => h.note === 'Selamat!')).toBe(true);
  });
});

describe('10. Otorisasi role & tutup/hapus lowongan', () => {
  it('pencari tidak dapat membuat lowongan (403), tamu (401)', async () => {
    as(seeker);
    const body = { title: 'X', description: 'deskripsi panjang', location: 'Mataram', employmentType: 'FULL_TIME' as const };
    expect((await fail(jobsApi.create(body))).status).toBe(403);
    tokenStore.clear();
    expect((await fail(jobsApi.create(body))).status).toBe(401);
  });
  it('tutup lalu hapus lowongan: hilang dari daftar publik', async () => {
    as(company);
    expect((await jobsApi.update(vacancyId, { status: 'CLOSED' })).status).toBe('CLOSED');
    await jobsApi.remove(vacancyId);
    tokenStore.clear();
    const list = await jobsApi.list({ q: run });
    expect(list.data.some((j) => j.id === vacancyId)).toBe(false);
  });
  it('CORS: origin frontend diizinkan', async () => {
    const r = await fetch(`${API_URL}/api/v2/lowongan`, { method: 'OPTIONS', headers: { Origin: 'http://localhost:5173', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } });
    expect(r.headers.get('access-control-allow-origin')).toBe('http://localhost:5173');
  });
  it('ApiError selalu berbentuk konsisten', () => {
    expect(new ApiError('x', 400)).toBeInstanceOf(Error);
  });
});
