/** Regresi bug audit 16 Desember 2026. Dijalankan terhadap stack yang hidup lewat Gateway. */
import { api, uniq } from './helpers';

const day = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const NIL = '7b7b0b1e-1c1c-4c4c-8c8c-123456789012';
let a: string, b: string, company: string;

const job = (extra: object = {}) => api.post('/api/v1/lowongan', {
  title: 'Uji Regresi', description: 'Deskripsi lowongan uji regresi', location: 'Mataram', employmentType: 'FULL_TIME', ...extra,
}, company);

beforeAll(async () => {
  const password = `Uji-${uniq()}`;
  const seeker = async () => (await api.post('/api/v1/pencari/register', { email: `sari${uniq()}@example.com`, password, fullName: 'Sari Uji' })).body.accessToken;
  a = await seeker();
  b = await seeker();
  company = (await api.post('/api/v1/perusahaan/register', { email: `hrd${uniq()}@contoh.co.id`, password, fullName: 'HRD Uji', companyName: 'PT Uji Regresi' })).body.accessToken;
});

describe('Batas lamaran', () => {
  it('lowongan OPEN dengan batas lampau ditolak; batas mendatang dan DRAFT diterima', async () => {
    expect((await job({ deadline: '2026-01-01' })).status).toBe(400);
    expect((await job({ deadline: '2026-01-01', status: 'DRAFT' })).status).toBe(201);
    const next = await job({ deadline: day(1) });
    expect(next.status).toBe(201);
    expect((await api.post('/api/v1/lamaran', { vacancyId: next.body.id }, a)).status).toBe(201);
  });
  it('draf lewat batas tidak bisa dibuka sebelum batasnya diganti', async () => {
    const j = (await job({ deadline: '2026-01-01', status: 'DRAFT' })).body;
    expect((await api.put(`/api/v1/lowongan/${j.id}`, { status: 'OPEN' }, company)).status).toBe(400);
    expect((await api.put(`/api/v1/lowongan/${j.id}`, { status: 'OPEN', deadline: day(7) }, company)).status).toBe(200);
  });
});

describe('CV pada lamaran', () => {
  it('CV orang lain atau CV fiktif ditolak, CV sendiri diterima', async () => {
    const j = (await job()).body;
    const cv = async (t: string) => (await api.post('/api/v1/pencari/resume', { title: 'CV Uji', fileUrl: 'https://example.com/cv.pdf' }, t)).body.id;
    const [own, other] = [await cv(a), await cv(b)];
    expect((await api.post('/api/v1/lamaran', { vacancyId: j.id, resumeId: other }, a)).status).toBe(400);
    expect((await api.post('/api/v1/lamaran', { vacancyId: j.id, resumeId: NIL }, a)).status).toBe(400);
    expect((await api.post('/api/v1/lamaran', { vacancyId: j.id, resumeId: own }, a)).status).toBe(201);
  });
});

describe('Mengosongkan nilai opsional', () => {
  it('lowongan: batas dan gaji', async () => {
    const j = (await job({ deadline: day(5), salaryMin: 5_000_000, salaryMax: 6_000_000 })).body;
    const r = await api.put(`/api/v1/lowongan/${j.id}`, { deadline: null, salaryMin: null, salaryMax: 1_000_000 }, company);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ deadline: null, salaryMin: null, salaryMax: 1_000_000 });
  });
  it('profil: tanggal lahir; pendidikan: tahun selesai dan IPK', async () => {
    await api.put('/api/v1/pencari/profil', { birthDate: '2000-01-01' }, a);
    expect((await api.put('/api/v1/pencari/profil', { birthDate: null }, a)).body.birthDate).toBeNull();
    const e = (await api.post('/api/v1/pencari/pendidikan', { institution: 'STMIK', level: 'S1', startYear: 2020, endYear: 2024, gpa: 3.5 }, a)).body;
    const r = await api.put(`/api/v1/pencari/pendidikan/${e.id}`, { institution: 'STMIK', level: 'S1', startYear: 2020, endYear: null, gpa: null }, a);
    expect(r.body).toMatchObject({ endYear: null, gpa: null });
  });
});

describe('Input buruk menghasilkan 400, bukan 500 atau data rusak', () => {
  it.each([
    ['judul spasi', { title: '     ' }], ['gaji melebihi INT', { salaryMax: 99_999_999_999 }],
    ['kategori fiktif', { categoryId: NIL }], ['status null', { status: null }],
  ])('lowongan: %s', async (_n, extra) => expect((await job(extra)).status).toBe(400));
  it('profil & pendidikan & CV', async () => {
    expect((await api.put('/api/v1/pencari/profil', { fullName: null }, a)).status).toBe(400);
    expect((await api.post('/api/v1/pencari/pendidikan', { institution: 'STMIK', level: 'S1', startYear: 2020, endYear: 2010 }, a)).status).toBe(400);
    expect((await api.post('/api/v1/pencari/resume', { title: 'CV', fileUrl: 'ftp://example.com/cv' }, a)).status).toBe(400);
  });
});

describe('Pembatasan penyalahgunaan', () => {
  it('login salah berulang -> 429', async () => {
    const email = `x${uniq()}@example.com`;
    const s: number[] = [];
    for (let i = 0; i < 11; i++) s.push((await api.post('/api/v1/pencari/login', { email, password: 'salah-terus' })).status);
    expect(s.slice(0, 10).every((x) => x === 401)).toBe(true);
    expect(s[10]).toBe(429);
  });
  it('GraphQL: 10 alias boleh, 200 alias ditolak', async () => {
    const q = (n: number) => `{${Array.from({ length: n }, (_, i) => `a${i}: lowonganList(limit: 1) { total }`).join(' ')}}`;
    expect((await api.gql(q(10))).body.errors).toBeUndefined();
    const r = await api.gql(q(200));
    expect(r.body.data).toBeUndefined();
    expect(r.body.errors[0].message).toMatch(/Maksimal 30/);
  });
  it('header keamanan terpasang', async () => {
    const h = (await api.get('/api/v1/health')).headers;
    expect(h.get('x-content-type-options')).toBe('nosniff');
    expect(h.get('x-powered-by')).toBeNull();
  });
});
