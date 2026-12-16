/** Unggah CV PDF dan hak akses berkasnya, lewat Gateway terhadap stack yang hidup. */
import { GW, api, uniq } from './helpers';

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
let owner: string, other: string, hired: string, stranger: string;

async function upload(token: string | undefined, content: Buffer, name = 'CV Sari – É.pdf', title = 'CV Unggahan') {
  const form = new FormData();
  form.append('title', title);
  form.append('isPrimary', 'true');
  form.append('file', new Blob([new Uint8Array(content)], { type: 'application/pdf' }), name);
  const r = await fetch(`${GW}/api/v1/pencari/resume/upload`, { method: 'POST', body: form, headers: token ? { authorization: `Bearer ${token}` } : {} });
  return { status: r.status, body: await r.json() as any };
}
const open = (id: string, token?: string) =>
  fetch(`${GW}/api/v1/pencari/resume/${id}/file`, { headers: token ? { authorization: `Bearer ${token}` } : {} });

beforeAll(async () => {
  const password = `Uji-${uniq()}`;
  const seeker = async () => (await api.post('/api/v1/pencari/register', { email: `sari${uniq()}@example.com`, password, fullName: 'Sari Uji' })).body.accessToken;
  const company = async () => (await api.post('/api/v1/perusahaan/register', { email: `hrd${uniq()}@contoh.co.id`, password, fullName: 'HRD Uji', companyName: 'PT Uji CV' })).body.accessToken;
  [owner, other, hired, stranger] = [await seeker(), await seeker(), await company(), await company()];
});

describe('Unggah CV PDF', () => {
  let id: string;
  it('PDF tersimpan dan isinya kembali utuh untuk pemilik', async () => {
    const r = await upload(owner, PDF);
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ title: 'CV Unggahan', fileName: 'CV Sari – É.pdf', fileSize: PDF.length, isPrimary: true });
    expect(r.body.file).toBeUndefined();
    id = r.body.id;
    const f = await open(id, owner);
    expect(f.status).toBe(200);
    expect(f.headers.get('content-type')).toBe('application/pdf');
    expect(f.headers.get('cache-control')).toContain('no-store');
    expect(Buffer.from(await f.arrayBuffer()).equals(PDF)).toBe(true);
  });
  it('hanya pemilik dan perusahaan yang dilamar yang bisa membuka', async () => {
    expect((await open(id)).status).toBe(401);
    expect((await open(id, other)).status).toBe(403);
    expect((await open(id, hired)).status).toBe(403);
    const job = (await api.post('/api/v1/lowongan', { title: 'Uji CV', description: 'Lowongan uji unggah CV', location: 'Mataram', employmentType: 'FULL_TIME' }, hired)).body;
    const app = await api.post('/api/v1/lamaran', { vacancyId: job.id, resumeId: id }, owner);
    expect(app.status).toBe(201);
    expect((await open(id, hired)).status).toBe(200);
    expect((await open(id, stranger)).status).toBe(403);
    const full = await api.get(`/api/v1/lamaran/${app.body.id}/lengkap`, hired);
    expect(full.body.seeker.resume).toMatchObject({ id, fileName: 'CV Sari – É.pdf' });
  });
  it('menolak berkas palsu, terlalu besar, kosong, tanpa login, dan role perusahaan', async () => {
    expect((await upload(owner, Buffer.from('<html>bukan pdf</html>'))).status).toBe(400);
    expect((await upload(owner, Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024)]))).status).toBe(413);
    expect((await upload(owner, Buffer.alloc(0))).status).toBe(400);
    expect((await upload(undefined, PDF)).status).toBe(401);
    expect((await upload(hired, PDF)).status).toBe(403);
  });
  it('menerima PDF tepat 5 MB dan membatasi 5 CV unggahan', async () => {
    expect((await upload(other, Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024 - PDF.length)]))).status).toBe(201);
    for (let i = 0; i < 4; i++) expect((await upload(other, PDF)).status).toBe(201);
    expect((await upload(other, PDF)).status).toBe(400);
  });
  it('CV dihapus -> berkas ikut hilang', async () => {
    expect((await api.del(`/api/v1/pencari/resume/${id}`, owner)).status).toBe(204);
    expect((await open(id, owner)).status).toBe(404);
  });
});
