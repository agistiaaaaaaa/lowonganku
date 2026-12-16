# LowonganKu – Bursa Kerja Lokal

Platform lowongan kerja lokal berbasis **microservices** (tugas praktikum Web Service, STMIK Lombok),
lengkap dengan aplikasi web React untuk pencari kerja dan perusahaan.

```mermaid
flowchart LR
  C[web: React + Vite :5173] -->|REST /api/v1, /api/v2 + GraphQL /graphql| G[api-gateway :3000]
  G -->|HTTP + Internal JWT| P[service-pencari :3001]
  G -->|HTTP + Internal JWT| L[service-lowongan :3002]
  G -->|HTTP + Internal JWT| A[service-lamaran :3003]
  A -->|komposisi| P
  A -->|komposisi| L
  P --- DP[(MySQL: db_pencari)]
  L --- DL[(MySQL: db_lowongan)]
  A --- DA[(MySQL: db_lamaran)]
```

| Komponen | Tanggung jawab | Database |
|---|---|---|
| `web` | Aplikasi web (React, TypeScript, Tailwind): situs publik, dashboard pencari & perusahaan | n/a |
| `api-gateway` | Entry point tunggal, JWT, RBAC, REST v1/v2, GraphQL, validasi, logging | n/a |
| `service-pencari` | Akun & profil pencari, pendidikan, keahlian, CV | `db_pencari` |
| `service-lowongan` | Akun & profil perusahaan, lowongan, kategori, persyaratan | `db_lowongan` |
| `service-lamaran` | Lamaran, status, riwayat, **endpoint komposisi** | `db_lamaran` |

Laporan kepatuhan dan bukti uji: [`docs/compliance-audit.md`](docs/compliance-audit.md).
Dokumentasi frontend (arsitektur, peta halaman, keamanan sesi, pengujian): [`docs/frontend.md`](docs/frontend.md).

## Prasyarat

- Node.js 22 LTS atau lebih baru (sudah diuji di 25.9) dan npm 10+
- Docker Desktop (Compose v2)

## Menjalankan dengan Docker Compose (semua komponen)

```bash
cp .env.example .env            # lalu ganti semua secret
# jika port 3000 sudah dipakai, ubah GATEWAY_PORT di .env
npm install                     # menghasilkan package-lock.json
docker compose up -d --build
curl http://localhost:3000/api/v1/health
# aplikasi web: http://localhost:5173 (WEB_PORT)
```

Migrasi Prisma dijalankan otomatis saat container service start. Kategori lowongan di-seed oleh `service-lowongan`.

## Menjalankan mode development (service di host, MySQL di Docker)

```bash
npm install
npm run db:up                                   # 3 container MySQL (127.0.0.1:3311-3313)
npm run build:libs && npm run prisma:generate
for s in service-pencari service-lowongan service-lamaran; do node scripts/run.cjs $s npx prisma migrate deploy; done
npm run build
node scripts/run.cjs service-lowongan node dist/seed.js
node scripts/dev.cjs                            # menjalankan 3 service + gateway

# frontend (terminal lain)
cp apps/web/.env.example apps/web/.env          # VITE_API_URL = URL Gateway Anda
npm run dev -w web                              # http://localhost:5173
```

## Pengujian

```bash
npm run test:unit                                           # unit test
GATEWAY_URL=http://localhost:3000 npm run test:api          # API test terhadap stack yang berjalan

# frontend
npm run typecheck -w web && npm test -w web                # TypeScript + test komponen
npm run test:integration -w web                             # service frontend -> Gateway (VITE_API_URL)
npm run qa:chrome -w web                                    # QA end-to-end di Chrome headless (Vite + Gateway aktif)
```

`tests/api/resilience.spec.ts` (service mati atau lambat) hanya berjalan di mode development.

## Endpoint utama (lewat Gateway)

| Method | Path | Akses |
|---|---|---|
| POST | `/api/v1/pencari/register`, `/api/v1/pencari/login` | Publik |
| POST | `/api/v1/perusahaan/register`, `/api/v1/perusahaan/login` | Publik |
| GET | `/api/v1/auth/me` | Login |
| GET/PUT | `/api/v1/pencari/profil` | PENCARI |
| GET/POST, PUT/DELETE `/:id` | `/api/v1/pencari/pendidikan` | PENCARI |
| GET/POST, DELETE `/:id` | `/api/v1/pencari/keahlian`, `/api/v1/pencari/resume` | PENCARI |
| POST | `/api/v1/pencari/resume/upload` (multipart: `file` PDF maks. 5 MB, `title`, `isPrimary`) | PENCARI |
| GET | `/api/v1/pencari/resume/:id/file` | Pemilik CV / perusahaan yang dilamar |
| GET | `/api/v1/pencari/:id` | PERUSAHAAN (hanya pelamar ke lowongannya) |
| GET/PUT | `/api/v1/perusahaan/profil` | PERUSAHAAN |
| GET | `/api/v1/kategori` | Publik |
| GET | `/api/v1/lowongan` (array, *deprecated*) | Publik |
| GET | `/api/v2/lowongan` (envelope `{data, meta}`) | Publik |
| GET | `/api/v1/lowongan/:id` | Publik |
| GET | `/api/v1/lowongan/saya` | PERUSAHAAN |
| POST, PUT/DELETE `/:id` | `/api/v1/lowongan` | PERUSAHAAN (pemilik) |
| POST, GET | `/api/v1/lamaran` | POST: PENCARI; GET: keduanya (data milik sendiri) |
| GET | `/api/v1/lamaran/:id` | Pemilik / perusahaan terkait |
| GET | `/api/v1/lamaran/:id/lengkap` | Pemilik / perusahaan terkait (**komposisi 3 service**) |
| PATCH | `/api/v1/lamaran/:id/status` | PERUSAHAAN pemilik lowongan |
| GET | `/api/v1/health` | Publik |
| POST | `/graphql` | `lowonganList`, `lowongan`, `profilPencari`, `lamaranLengkap` |

### Perbedaan kontrak v1 dan v2 (`GET /lowongan`)

```jsonc
// v1: array datar
[{ "id": "…", "title": "Frontend Developer", "companyName": "PT Contoh", "salaryMin": 4000000, "salaryMax": 8000000, … }]

// v2: envelope + objek bersarang
{ "data": [{ "id": "…", "title": "Frontend Developer",
             "company": { "id": "…", "name": "PT Contoh", "city": "Mataram" },
             "salary": { "min": 4000000, "max": 8000000, "currency": "IDR" }, … }],
  "meta": { "page": 1, "limit": 10, "total": 1, "totalPages": 1 } }
```

### Contoh GraphQL

```graphql
query ($id: ID!) {
  lamaranLengkap(id: $id) {
    status
    histories { toStatus changedAt }
    pencari { fullName email skills { name } }   # service-pencari
    lowongan { title perusahaan { name } }       # service-lowongan
  }
}
```

## Keamanan

- JWT publik hanya diterbitkan dan divalidasi Gateway (`JWT_SECRET`).
- Gateway → service memakai **token internal** berumur 60 detik dengan `aud` per service (`INTERNAL_JWT_SECRET`). Header identitas dari client tidak pernah dibaca.
- Di Docker, port service tidak dipublikasikan, sehingga hanya Gateway yang dapat diakses.
- Password disimpan sebagai hash bcrypt dan tidak pernah dikembalikan API.
- Identitas (`seekerId`, `companyId`) selalu diambil dari token; field tersebut di body ditolak.
- Setiap service memakai user MySQL sendiri yang hanya punya akses ke database-nya.
