/**
 * Uji ketahanan endpoint komposisi saat salah satu microservice tidak tersedia atau lambat.
 * Spec ini menyalakan instance tambahan (tidak mengganggu stack utama):
 *  - gateway :3101 -> lamaran :3013 -> PENCARI_URL mati (port 3999)
 *  - gateway :3102 -> lamaran :3014 -> LOWONGAN_URL lambat (server :3998 tidak pernah menjawab), timeout 1000 ms
 * Memerlukan mode development lokal (service dijalankan dengan scripts/dev.cjs).
 */
import { ChildProcess, spawn } from 'child_process';
import * as http from 'http';
import * as path from 'path';
import { api, uniq, http as req } from './helpers';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { serviceEnv } = require('../../scripts/env.cjs');

const ROOT = path.join(__dirname, '..', '..');
const procs: ChildProcess[] = [];
let slowServer: http.Server;
let applicationId: string;
let seekerToken: string;

function start(app: string, env: Record<string, string>) {
  const p = spawn(process.execPath, ['dist/main.js'], {
    cwd: path.join(ROOT, 'apps', app),
    env: { ...process.env, ...serviceEnv(app), ...env },
    stdio: 'ignore',
  });
  procs.push(p);
}

async function waitFor(url: string) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return;
    } catch { /* belum siap */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Tidak siap: ${url}`);
}

beforeAll(async () => {
  // Data nyata melalui gateway utama
  const s = await api.post('/api/v1/pencari/register', { email: `r${uniq()}@example.com`, password: 'Rahasia123!', fullName: 'Rina' });
  const c = await api.post('/api/v1/perusahaan/register', { email: `r${uniq()}@pt.co.id`, password: 'Rahasia123!', fullName: 'HR', companyName: 'PT Tahan Banting' });
  const v = await api.post('/api/v1/lowongan', { title: 'Backend Developer', description: 'NestJS microservices', location: 'Mataram', employmentType: 'FULL_TIME' }, c.body.accessToken);
  const a = await api.post('/api/v1/lamaran', { vacancyId: v.body.id }, s.body.accessToken);
  expect(a.status).toBe(201);
  applicationId = a.body.id;
  seekerToken = s.body.accessToken;

  slowServer = http.createServer(() => { /* sengaja tidak pernah merespons */ }).listen(3998);

  start('service-lamaran', { PORT: '3013', PENCARI_URL: 'http://127.0.0.1:3999' });
  start('service-lamaran', { PORT: '3014', LOWONGAN_URL: 'http://127.0.0.1:3998', UPSTREAM_TIMEOUT_MS: '1000' });
  start('api-gateway', { PORT: '3101', LAMARAN_URL: 'http://localhost:3013' });
  start('api-gateway', { PORT: '3102', LAMARAN_URL: 'http://localhost:3014' });
  await Promise.all(['http://localhost:3013/health', 'http://localhost:3014/health', 'http://localhost:3101/api/v1/health', 'http://localhost:3102/api/v1/health'].map(waitFor));
}, 60000);

afterAll(async () => {
  procs.forEach((p) => p.kill());
  slowServer?.closeAllConnections?.();
  await new Promise((r) => slowServer?.close(() => r(undefined)));
});

describe('Ketahanan endpoint komposisi /lamaran/:id/lengkap', () => {
  it('service-pencari mati -> 503 dengan detail service yang gagal, TANPA data dummy', async () => {
    const r = await req('GET', `http://localhost:3101/api/v1/lamaran/${applicationId}/lengkap`, { token: seekerToken });
    expect(r.status).toBe(503);
    expect(r.body.failedServices).toEqual([expect.objectContaining({ service: 'service-pencari', status: 503 })]);
    expect(r.body.seeker).toBeUndefined();
    expect(r.body.job).toBeUndefined();
    expect(r.body.application).toBeUndefined();
  });

  it('service-lowongan lambat -> timeout ditangani, 503 dengan status upstream 504', async () => {
    const started = Date.now();
    const r = await req('GET', `http://localhost:3102/api/v1/lamaran/${applicationId}/lengkap`, { token: seekerToken });
    const elapsed = Date.now() - started;
    expect(r.status).toBe(503);
    expect(r.body.failedServices).toEqual([expect.objectContaining({ service: 'service-lowongan', status: 504 })]);
    expect(r.body.job).toBeUndefined();
    expect(elapsed).toBeLessThan(3000); // timeout 1000 ms dipatuhi, request tidak menggantung
  });

  it('Gateway utama (semua service sehat) tetap mengembalikan 200 untuk lamaran yang sama', async () => {
    const r = await api.get(`/api/v1/lamaran/${applicationId}/lengkap`, seekerToken);
    expect(r.status).toBe(200);
    expect(r.body.job.title).toBe('Backend Developer');
  });
});
