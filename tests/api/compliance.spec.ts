/**
 * Uji kepatuhan terhadap 5 persyaratan resmi tugas Microservices STMIK Lombok.
 * Semua uji dijalankan terhadap stack yang BENAR-BENAR berjalan (Gateway + 3 service + 3 MySQL),
 * tanpa mock. Jalankan: GATEWAY_URL=http://localhost:3000 npm run test:api
 */
import { LAMARAN_URL, LOWONGAN_URL, PENCARI_URL, api, directStatus, forgeToken, mysql, uniq } from './helpers';
const BLOCKED: Array<number | string> = [401, 'unreachable'];
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { loadRootEnv } = require('../../scripts/env.cjs');
const ENV = loadRootEnv();

const PASSWORD = 'Rahasia123!';

interface Ctx {
  seekerA: { token: string; id: string; email: string };
  seekerB: { token: string; id: string };
  companyA: { token: string; companyId: string };
  companyB: { token: string; companyId: string };
  vacancyId: string;
  applicationId: string;
}
const ctx = {} as Ctx;

beforeAll(async () => {
  const sA = await api.post('/api/v1/pencari/register', { email: `budi${uniq()}@example.com`, password: PASSWORD, fullName: 'Budi Santoso' });
  const sB = await api.post('/api/v1/pencari/register', { email: `sari${uniq()}@example.com`, password: PASSWORD, fullName: 'Sari Lestari' });
  const cA = await api.post('/api/v1/perusahaan/register', {
    email: `hrd${uniq()}@contoh.co.id`, password: PASSWORD, fullName: 'HRD Contoh', companyName: 'PT Contoh Lombok', city: 'Mataram',
  });
  const cB = await api.post('/api/v1/perusahaan/register', {
    email: `hrd${uniq()}@lain.co.id`, password: PASSWORD, fullName: 'HRD Lain', companyName: 'CV Lain Sumbawa', city: 'Sumbawa',
  });
  for (const r of [sA, sB, cA, cB]) expect(r.status).toBe(201);
  ctx.seekerA = { token: sA.body.accessToken, id: sA.body.user.id, email: sA.body.user.email };
  ctx.seekerB = { token: sB.body.accessToken, id: sB.body.user.id };
  ctx.companyA = { token: cA.body.accessToken, companyId: cA.body.user.companyId };
  ctx.companyB = { token: cB.body.accessToken, companyId: cB.body.user.companyId };
});

// =====================================================================================
describe('R1: Tepat 3 microservice + 1 API Gateway', () => {
  it('Gateway melaporkan tepat 3 service, semuanya up, masing-masing dengan database berbeda', async () => {
    const r = await api.get('/api/v1/health');
    expect(r.status).toBe(200);
    expect(r.body.gateway).toBe('up');
    expect(r.body.services.map((s: any) => s.service).sort()).toEqual(['service-lamaran', 'service-lowongan', 'service-pencari']);
    expect(r.body.services.every((s: any) => s.status === 'up')).toBe(true);
    expect(r.body.services.map((s: any) => s.database).sort()).toEqual(['db_lamaran', 'db_lowongan', 'db_pencari']);
  });

  it('Microservice menolak request langsung tanpa token internal dari Gateway (401)', async () => {
    for (const url of [`${PENCARI_URL}/pencari/me`, `${LOWONGAN_URL}/lowongan`, `${LAMARAN_URL}/lamaran`]) {
      expect(BLOCKED).toContain(await directStatus(url));
    }
  });

  it('Header identitas palsu dari client tidak dipercaya oleh service', async () => {
    expect(BLOCKED).toContain(await directStatus(`${PENCARI_URL}/pencari/me`, { 'x-user-id': ctx.seekerA.id, 'x-user-role': 'PENCARI' }));
  });

  it('Token internal yang ditandatangani dengan secret salah ditolak (401)', async () => {
    const forged = forgeToken({ sub: ctx.seekerA.id, role: 'SERVICE', caller: 'hacker', aud: 'service-pencari', iss: 'lowonganku-internal' }, 'secret-palsu-yang-tidak-diketahui-xxxxxxxx');
    expect(BLOCKED).toContain(await directStatus(`${PENCARI_URL}/pencari/${ctx.seekerA.id}`, { 'x-internal-token': forged }));
  });

  it('Token internal untuk service lain (audience berbeda) ditolak', async () => {
    const tokenForLowongan = forgeToken(
      { sub: 'api-gateway', role: 'SERVICE', caller: 'api-gateway', aud: 'service-lowongan', iss: 'lowonganku-internal' },
      ENV.INTERNAL_JWT_SECRET,
    );
    expect(BLOCKED).toContain(await directStatus(`${PENCARI_URL}/pencari/${ctx.seekerA.id}`, { 'x-internal-token': tokenForLowongan }));
  });
});

// =====================================================================================
describe('R3: Database terpisah untuk setiap microservice', () => {
  const dbs = [
    { c: 'lowonganku-mysql-pencari-1', u: 'pencari_user', p: ENV.PENCARI_DB_PASSWORD, db: 'db_pencari', tables: ['educations', 'resume_files', 'resumes', 'seeker_profiles', 'skills', 'users'] },
    { c: 'lowonganku-mysql-lowongan-1', u: 'lowongan_user', p: ENV.LOWONGAN_DB_PASSWORD, db: 'db_lowongan', tables: ['companies', 'employer_users', 'job_categories', 'job_requirements', 'job_vacancies'] },
    { c: 'lowonganku-mysql-lamaran-1', u: 'lamaran_user', p: ENV.LAMARAN_DB_PASSWORD, db: 'db_lamaran', tables: ['application_histories', 'applications'] },
  ];

  it.each(dbs)('$db hanya berisi tabel milik service-nya', ({ c, u, p, db, tables }) => {
    const r = mysql(c, u, p, `SELECT table_name FROM information_schema.tables WHERE table_schema='${db}' AND table_name <> '_prisma_migrations' ORDER BY table_name`);
    expect(r.ok).toBe(true);
    expect(r.out.split(/\r?\n/).sort()).toEqual(tables);
  });

  it.each(dbs)('server MySQL $db hanya memiliki satu database aplikasi', ({ c, u, p, db }) => {
    const r = mysql(c, u, p, 'SHOW DATABASES');
    const appDbs = r.out.split(/\r?\n/).filter((d) => d.startsWith('db_'));
    expect(appDbs).toEqual([db]);
  });

  it('Tidak ada foreign key lintas database di db_lamaran (relasi lewat API)', () => {
    const d = dbs[2];
    const r = mysql(d.c, d.u, d.p, "SELECT COUNT(*) FROM information_schema.referential_constraints WHERE constraint_schema='db_lamaran' AND referenced_table_name <> 'applications'");
    expect(r.out).toBe('0');
  });

  it('User database satu service tidak bisa mengakses database service lain', () => {
    const r = mysql('lowonganku-mysql-pencari-1', 'pencari_user', ENV.PENCARI_DB_PASSWORD, 'CREATE DATABASE db_lowongan');
    expect(r.ok).toBe(false);
    expect(r.out).toMatch(/denied/i);
  });

  it('Data tersimpan di database milik service yang benar', () => {
    const p = mysql('lowonganku-mysql-pencari-1', 'pencari_user', ENV.PENCARI_DB_PASSWORD, `SELECT COUNT(*) FROM db_pencari.users WHERE id='${ctx.seekerA.id}'`);
    expect(p.out).toBe('1');
    const l = mysql('lowonganku-mysql-lowongan-1', 'lowongan_user', ENV.LOWONGAN_DB_PASSWORD, `SELECT COUNT(*) FROM db_lowongan.companies WHERE id='${ctx.companyA.companyId}'`);
    expect(l.out).toBe('1');
  });

  it('Password disimpan sebagai hash bcrypt, bukan plaintext', () => {
    const r = mysql('lowonganku-mysql-pencari-1', 'pencari_user', ENV.PENCARI_DB_PASSWORD, `SELECT password_hash FROM db_pencari.users WHERE id='${ctx.seekerA.id}'`);
    expect(r.out).toMatch(/^\$2[aby]\$10\$/);
    expect(r.out).not.toContain(PASSWORD);
  });
});

// =====================================================================================
describe('R4a: JWT & tepat 2 role (PENCARI, PERUSAHAAN)', () => {
  it('Register mengembalikan JWT dan tidak mengembalikan password', async () => {
    const r = await api.post('/api/v1/pencari/register', { email: `x${uniq()}@example.com`, password: PASSWORD, fullName: 'Tes' });
    expect(r.status).toBe(201);
    expect(r.body.accessToken).toBeDefined();
    expect(JSON.stringify(r.body)).not.toMatch(/password/i);
  });

  it('Login pencari & perusahaan menghasilkan JWT dengan role yang benar', async () => {
    const s = await api.post('/api/v1/pencari/login', { email: ctx.seekerA.email, password: PASSWORD });
    expect(s.status).toBe(200);
    const payload = JSON.parse(Buffer.from(s.body.accessToken.split('.')[1], 'base64url').toString());
    expect(payload.role).toBe('PENCARI');
    expect(payload.sub).toBe(ctx.seekerA.id);

    const me = await api.get('/api/v1/auth/me', ctx.companyA.token);
    expect(me.body.role).toBe('PERUSAHAAN');
    expect(me.body.companyId).toBe(ctx.companyA.companyId);
  });

  it('Password salah -> 401', async () => {
    const r = await api.post('/api/v1/pencari/login', { email: ctx.seekerA.email, password: 'salah-password' });
    expect(r.status).toBe(401);
  });

  it('Akun pencari tidak bisa login di endpoint perusahaan', async () => {
    const r = await api.post('/api/v1/perusahaan/login', { email: ctx.seekerA.email, password: PASSWORD });
    expect(r.status).toBe(401);
  });

  it('Tanpa token -> 401; token rusak -> 401', async () => {
    expect((await api.get('/api/v1/pencari/profil')).status).toBe(401);
    expect((await api.get('/api/v1/pencari/profil', 'abc.def.ghi')).status).toBe(401);
  });

  it('Token dengan role dipalsukan (ditandatangani secret lain) -> 401', async () => {
    const fake = forgeToken({ sub: ctx.seekerA.id, role: 'PERUSAHAAN', companyId: ctx.companyA.companyId, iss: 'lowonganku-gateway' }, 'bukan-secret-asli-xxxxxxxxxxxxxxxxxxxxxxxx');
    expect((await api.get('/api/v1/lowongan/saya', fake)).status).toBe(401);
  });

  it('Role selain PENCARI/PERUSAHAAN ditolak walaupun tanda tangan valid', async () => {
    const admin = forgeToken({ sub: ctx.seekerA.id, role: 'ADMIN', email: 'a@a.a', iss: 'lowonganku-gateway' }, ENV.JWT_SECRET);
    expect((await api.get('/api/v1/auth/me', admin)).status).toBe(401);
  });

  it('RBAC: PENCARI tidak boleh membuat lowongan (403)', async () => {
    const r = await api.post('/api/v1/lowongan', { title: 'X', description: 'Deskripsi lowongan', location: 'Mataram', employmentType: 'FULL_TIME' }, ctx.seekerA.token);
    expect(r.status).toBe(403);
  });

  it('RBAC: PERUSAHAAN tidak boleh mengakses profil pencari miliknya (403)', async () => {
    expect((await api.get('/api/v1/pencari/profil', ctx.companyA.token)).status).toBe(403);
  });
});

// =====================================================================================
describe('R4b: REST API: CRUD lowongan, lamaran, status', () => {
  it('Perusahaan membuat lowongan (companyId dari JWT)', async () => {
    const cats = await api.get('/api/v1/kategori');
    expect(cats.status).toBe(200);
    expect(cats.body.length).toBeGreaterThan(0);
    const r = await api.post('/api/v1/lowongan', {
      title: 'Frontend Developer', description: 'Membangun antarmuka React untuk LowonganKu.', location: 'Mataram',
      employmentType: 'FULL_TIME', salaryMin: 4000000, salaryMax: 7000000, categoryId: cats.body[0].id,
      requirements: [{ type: 'SKILL', description: 'React + TypeScript' }, { type: 'EDUCATION', description: 'Minimal D3' }],
    }, ctx.companyA.token);
    expect(r.status).toBe(201);
    expect(r.body.companyId).toBe(ctx.companyA.companyId);
    expect(r.body.requirements).toHaveLength(2);
    ctx.vacancyId = r.body.id;
  });

  it('Validasi request: salaryMin > salaryMax ditolak (400); field tidak dikenal ditolak (400)', async () => {
    const a = await api.post('/api/v1/lowongan', { title: 'Tes', description: 'Deskripsi panjang', location: 'X', employmentType: 'FULL_TIME', salaryMin: 9, salaryMax: 1 }, ctx.companyA.token);
    expect(a.status).toBe(400);
    const b = await api.post('/api/v1/lowongan', { title: 'Tes', description: 'Deskripsi panjang', location: 'X', employmentType: 'FULL_TIME', companyId: ctx.companyB.companyId }, ctx.companyA.token);
    expect(b.status).toBe(400);
  });

  it('Publik dapat melihat daftar & detail lowongan', async () => {
    const d = await api.get(`/api/v1/lowongan/${ctx.vacancyId}`);
    expect(d.status).toBe(200);
    expect(d.body.title).toBe('Frontend Developer');
    expect(d.body.company.name).toBe('PT Contoh Lombok');
  });

  it('Perusahaan A dapat mengubah lowongannya; Perusahaan B ditolak (403)', async () => {
    const ok = await api.put(`/api/v1/lowongan/${ctx.vacancyId}`, { salaryMax: 8000000 }, ctx.companyA.token);
    expect(ok.status).toBe(200);
    expect(ok.body.salaryMax).toBe(8000000);
    const no = await api.put(`/api/v1/lowongan/${ctx.vacancyId}`, { title: 'Dibajak' }, ctx.companyB.token);
    expect(no.status).toBe(403);
    expect((await api.del(`/api/v1/lowongan/${ctx.vacancyId}`, ctx.companyB.token)).status).toBe(403);
  });

  it('Pencari mengelola profil, pendidikan, keahlian, CV miliknya', async () => {
    const p = await api.put('/api/v1/pencari/profil', { phone: '081234567890', city: 'Mataram', summary: 'Lulusan STMIK Lombok' }, ctx.seekerA.token);
    expect(p.status).toBe(200);
    expect(p.body.city).toBe('Mataram');
    expect((await api.post('/api/v1/pencari/pendidikan', { institution: 'STMIK Lombok', level: 'S1', major: 'Teknik Informatika', startYear: 2021, endYear: 2025, gpa: 3.6 }, ctx.seekerA.token)).status).toBe(201);
    expect((await api.post('/api/v1/pencari/keahlian', { name: 'React', level: 'ADVANCED' }, ctx.seekerA.token)).status).toBe(201);
    expect((await api.post('/api/v1/pencari/keahlian', { name: 'React' }, ctx.seekerA.token)).status).toBe(409);
    const cv = await api.post('/api/v1/pencari/resume', { title: 'CV Budi 2026', fileUrl: 'https://example.com/cv-budi.pdf', isPrimary: true }, ctx.seekerA.token);
    expect(cv.status).toBe(201);
    const prof = await api.get('/api/v1/pencari/profil', ctx.seekerA.token);
    expect(prof.body.educations).toHaveLength(1);
    expect(prof.body.skills).toHaveLength(1);
    expect(prof.body.resumes).toHaveLength(1);
    expect(JSON.stringify(prof.body)).not.toMatch(/password/i);
  });

  it('Pencari B tidak bisa menghapus keahlian milik Pencari A (403)', async () => {
    const prof = await api.get('/api/v1/pencari/profil', ctx.seekerA.token);
    const skillId = prof.body.skills[0].id;
    expect((await api.del(`/api/v1/pencari/keahlian/${skillId}`, ctx.seekerB.token)).status).toBe(403);
  });

  it('Pencari mengirim lamaran; seekerId di body DITOLAK (identitas hanya dari JWT)', async () => {
    const spoof = await api.post('/api/v1/lamaran', { vacancyId: ctx.vacancyId, seekerId: ctx.seekerB.id }, ctx.seekerA.token);
    expect(spoof.status).toBe(400);
    const r = await api.post('/api/v1/lamaran', { vacancyId: ctx.vacancyId, coverLetter: 'Saya tertarik.' }, ctx.seekerA.token);
    expect(r.status).toBe(201);
    expect(r.body.seekerId).toBe(ctx.seekerA.id);
    expect(r.body.companyId).toBe(ctx.companyA.companyId);
    expect(r.body.status).toBe('PENDING');
    ctx.applicationId = r.body.id;
  });

  it('Lamaran ganda -> 409; perusahaan tidak boleh melamar -> 403; lowongan fiktif -> 404', async () => {
    expect((await api.post('/api/v1/lamaran', { vacancyId: ctx.vacancyId }, ctx.seekerA.token)).status).toBe(409);
    expect((await api.post('/api/v1/lamaran', { vacancyId: ctx.vacancyId }, ctx.companyA.token)).status).toBe(403);
    expect((await api.post('/api/v1/lamaran', { vacancyId: '00000000-0000-4000-8000-000000000000' }, ctx.seekerB.token)).status).toBe(404);
  });

  it('Daftar lamaran terisolasi per pemilik', async () => {
    const a = await api.get('/api/v1/lamaran', ctx.seekerA.token);
    expect(a.body.items.map((x: any) => x.id)).toContain(ctx.applicationId);
    const b = await api.get('/api/v1/lamaran', ctx.seekerB.token);
    expect(b.body.items.map((x: any) => x.id)).not.toContain(ctx.applicationId);
    const ca = await api.get(`/api/v1/lamaran?vacancyId=${ctx.vacancyId}`, ctx.companyA.token);
    expect(ca.body.items.map((x: any) => x.id)).toContain(ctx.applicationId);
    const cb = await api.get('/api/v1/lamaran', ctx.companyB.token);
    expect(cb.body.items.map((x: any) => x.id)).not.toContain(ctx.applicationId);
  });

  it('Detail lamaran: Pencari B & Perusahaan B ditolak (403)', async () => {
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}`, ctx.seekerA.token)).status).toBe(200);
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}`, ctx.seekerB.token)).status).toBe(403);
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}`, ctx.companyB.token)).status).toBe(403);
  });

  it('Status: hanya perusahaan pemilik lowongan; transisi tervalidasi; riwayat tercatat', async () => {
    expect((await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'REVIEWED' }, ctx.seekerA.token)).status).toBe(403);
    expect((await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'REVIEWED' }, ctx.companyB.token)).status).toBe(403);
    expect((await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'ACCEPTED' }, ctx.companyA.token)).status).toBe(400); // PENDING -> ACCEPTED dilarang
    expect((await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'DIBAJAK' }, ctx.companyA.token)).status).toBe(400);
    const r1 = await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'REVIEWED', note: 'CV sedang ditinjau' }, ctx.companyA.token);
    expect(r1.status).toBe(200);
    expect(r1.body.status).toBe('REVIEWED');
    const r2 = await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'ACCEPTED', note: 'Selamat!' }, ctx.companyA.token);
    expect(r2.status).toBe(200);
    expect(r2.body.histories.map((h: any) => h.toStatus)).toEqual(['PENDING', 'REVIEWED', 'ACCEPTED']);
    expect((await api.patch(`/api/v1/lamaran/${ctx.applicationId}/status`, { status: 'REJECTED' }, ctx.companyA.token)).status).toBe(400); // final
  });

  it('Perusahaan hanya bisa melihat profil pencari yang melamar ke lowongannya', async () => {
    expect((await api.get(`/api/v1/pencari/${ctx.seekerA.id}`, ctx.companyA.token)).status).toBe(200);
    expect((await api.get(`/api/v1/pencari/${ctx.seekerA.id}`, ctx.companyB.token)).status).toBe(403);
    expect((await api.get(`/api/v1/pencari/${ctx.seekerB.id}`, ctx.companyA.token)).status).toBe(403);
  });
});

// =====================================================================================
describe('R2: Endpoint komposisi GET /api/v1/lamaran/:id/lengkap', () => {
  it('Menggabungkan data dari 3 service dengan data nyata', async () => {
    const r = await api.get(`/api/v1/lamaran/${ctx.applicationId}/lengkap`, ctx.companyA.token);
    expect(r.status).toBe(200);
    // dari service-lamaran (db_lamaran)
    expect(r.body.application.id).toBe(ctx.applicationId);
    expect(r.body.application.status).toBe('ACCEPTED');
    expect(r.body.application.histories).toHaveLength(3);
    // dari service-pencari (db_pencari)
    expect(r.body.seeker.id).toBe(ctx.seekerA.id);
    expect(r.body.seeker.name).toBe('Budi Santoso');
    expect(r.body.seeker.email).toBe(ctx.seekerA.email);
    expect(r.body.seeker.skills[0].name).toBe('React');
    // dari service-lowongan (db_lowongan)
    expect(r.body.job.id).toBe(ctx.vacancyId);
    expect(r.body.job.title).toBe('Frontend Developer');
    expect(r.body.job.company).toBe('PT Contoh Lombok');
    expect(r.body.sources).toEqual(['service-lamaran', 'service-pencari', 'service-lowongan']);
  });

  it('Pencari pemilik dapat mengakses; pihak lain ditolak (403); tanpa login 401', async () => {
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}/lengkap`, ctx.seekerA.token)).status).toBe(200);
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}/lengkap`, ctx.seekerB.token)).status).toBe(403);
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}/lengkap`, ctx.companyB.token)).status).toBe(403);
    expect((await api.get(`/api/v1/lamaran/${ctx.applicationId}/lengkap`)).status).toBe(401);
  });

  it('Lamaran tidak ada -> 404', async () => {
    expect((await api.get('/api/v1/lamaran/00000000-0000-4000-8000-000000000000/lengkap', ctx.companyA.token)).status).toBe(404);
  });
});

// =====================================================================================
describe('R4c: GraphQL menggabungkan data dari ketiga microservice', () => {
  it('Query daftar lowongan + field perusahaan', async () => {
    const r = await api.gql('query { lowonganList(q: "Frontend", limit: 5) { total items { id title perusahaan { name city } } } }');
    expect(r.status).toBe(200);
    expect(r.body.errors).toBeUndefined();
    const item = r.body.data.lowonganList.items.find((i: any) => i.id === ctx.vacancyId);
    expect(item.perusahaan.name).toBe('PT Contoh Lombok');
  });

  it('Query detail lowongan', async () => {
    const r = await api.gql('query($id: ID!) { lowongan(id: $id) { title salaryMax requirements { type description } category { name } perusahaan { name } } }', { id: ctx.vacancyId });
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.lowongan.requirements).toHaveLength(2);
    expect(r.body.data.lowongan.perusahaan.name).toBe('PT Contoh Lombok');
  });

  it('Query profil pencari (milik sendiri, butuh JWT)', async () => {
    const r = await api.gql('query { profilPencari { id fullName skills { name level } educations { institution } } }', undefined, ctx.seekerA.token);
    expect(r.body.errors).toBeUndefined();
    expect(r.body.data.profilPencari.id).toBe(ctx.seekerA.id);
    const noAuth = await api.gql('query { profilPencari { id } }');
    expect(noAuth.body.errors[0].message).toMatch(/token/i);
  });

  it('Query lamaranLengkap: service-lamaran + service-pencari + service-lowongan dalam satu request', async () => {
    const q = `query($id: ID!) { lamaranLengkap(id: $id) {
      id status histories { toStatus }
      pencari { fullName email skills { name } }
      lowongan { title perusahaan { name } }
    } }`;
    const r = await api.gql(q, { id: ctx.applicationId }, ctx.companyA.token);
    expect(r.body.errors).toBeUndefined();
    const d = r.body.data.lamaranLengkap;
    expect(d.status).toBe('ACCEPTED');
    expect(d.pencari.fullName).toBe('Budi Santoso');
    expect(d.lowongan.title).toBe('Frontend Developer');
    expect(d.lowongan.perusahaan.name).toBe('PT Contoh Lombok');
  });

  it('GraphQL tetap menerapkan otorisasi (perusahaan lain ditolak)', async () => {
    const r = await api.gql('query($id: ID!) { lamaranLengkap(id: $id) { id } }', { id: ctx.applicationId }, ctx.companyB.token);
    expect(r.body.data).toBeNull();
    expect(r.body.errors[0].message).toMatch(/tidak berhak/i);
  });
});

// =====================================================================================
describe('R5: API Versioning /v1 dan /v2', () => {
  it('v1 GET /lowongan -> array datar (kontrak lama)', async () => {
    const r = await api.get('/api/v1/lowongan?q=Frontend');
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(true);
    const v = r.body.find((x: any) => x.id === ctx.vacancyId);
    expect(v.companyName).toBe('PT Contoh Lombok');
    expect(v.salaryMax).toBe(8000000);
    expect(v.company).toBeUndefined();
    expect(r.headers.get('x-api-version')).toBe('1');
    expect(r.headers.get('deprecation')).toBe('true');
  });

  it('v2 GET /lowongan -> envelope {data, meta} + objek company & salary bersarang (kontrak baru)', async () => {
    const r = await api.get('/api/v2/lowongan?q=Frontend&limit=5&page=1');
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body)).toBe(false);
    expect(r.body.meta).toEqual(expect.objectContaining({ page: 1, limit: 5 }));
    expect(r.body.meta.total).toBeGreaterThanOrEqual(1);
    const v = r.body.data.find((x: any) => x.id === ctx.vacancyId);
    expect(v.company.name).toBe('PT Contoh Lombok');
    expect(v.salary).toEqual({ min: 4000000, max: 8000000, currency: 'IDR' });
    expect(v.companyName).toBeUndefined();
    expect(r.headers.get('x-api-version')).toBe('2');
  });

  it('Versi yang tidak ada (v3) -> 404', async () => {
    expect((await api.get('/api/v3/lowongan')).status).toBe(404);
  });
});

// =====================================================================================
describe('Soft delete lowongan', () => {
  it('Lowongan dihapus tidak tampil publik, tetapi lamaran lama tetap dapat dikomposisi', async () => {
    expect((await api.del(`/api/v1/lowongan/${ctx.vacancyId}`, ctx.companyA.token)).status).toBe(204);
    expect((await api.get(`/api/v1/lowongan/${ctx.vacancyId}`)).status).toBe(404);
    const r = await api.get(`/api/v1/lamaran/${ctx.applicationId}/lengkap`, ctx.seekerA.token);
    expect(r.status).toBe(200);
    expect(r.body.job.status).toBe('DELETED');
  });
});
