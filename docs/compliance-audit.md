# Compliance Audit: Persyaratan Resmi Tugas Microservices STMIK Lombok

**Proyek:** LowonganKu – Bursa Kerja Lokal
**Tanggal audit:** 10 Desember 2026
**Metode:** Pengujian otomatis terhadap stack yang benar-benar berjalan (bukan mock), dalam dua mode:

1. **Docker Compose penuh**: 3 MySQL, 3 service, dan 1 gateway di dalam container. Port service tidak di-publish ke host.
2. **Development lokal**: service berjalan dengan Node di host, MySQL di container.

Bukti mentah ada di folder [`test-evidence/`](test-evidence/):

| File | Isi |
|---|---|
| `compliance-docker-compose.txt` | Status container, uji akses langsung ke port service, health, 48 API test |
| `dev-mode-unit-api.txt` | 22 unit test, serta 48 compliance test + 3 resilience test (total 51 API test) |
| `build.txt` | Build TypeScript seluruh workspace |

## Status awal (sebelum perbaikan)

Repository **kosong**. Kelima persyaratan berstatus **FAIL** karena belum ada implementasi. Semua item di bawah diimplementasikan lalu diuji ulang.

## Tabel kepatuhan

| # | Persyaratan | Implementasi | Endpoint / komponen | Bukti pengujian | Status |
|---|---|---|---|---|---|
| 1 | **Tepat 3 microservice + 1 API Gateway** | `service-pencari` (:3001), `service-lowongan` (:3002), `service-lamaran` (:3003), `api-gateway` (:3000). Setiap app punya `package.json`, Dockerfile, dan proses sendiri. Service hanya menerima request bertoken internal (JWT HS256 60 detik, `aud` = nama service, secret `INTERNAL_JWT_SECRET` terpisah dari JWT publik). Di Compose, port service tidak di-publish. | `apps/*`, `docker-compose.yml`, `libs/common/src/internal-auth.guard.ts`, `GET /api/v1/health` | Suite **R1** (5 tes): health melaporkan tepat 3 service berstatus up; akses langsung tanpa token → 401; header `x-user-id` palsu → 401; token internal dengan secret salah → 401; token untuk audience lain → 401. Di Compose, port 3001–3003 tidak bisa dijangkau dari host. | **PASS** |
| 2 | **Endpoint komposisi menggabungkan ≥ 2 service** | `service-lamaran` membaca `db_lamaran`, lalu memanggil `service-pencari` dan `service-lowongan` secara paralel (`Promise.allSettled`) dengan timeout. Respons upstream divalidasi dengan schema Zod (respons di luar kontrak → 502). Jika ada service gagal, respons 503 dengan `failedServices`, tanpa data dummy. Akses dibatasi untuk pemilik lamaran atau perusahaan pemilik lowongan. | `GET /api/v1/lamaran/:id/lengkap` (`apps/service-lamaran/src/lamaran.service.ts` → `composite()`) | Suite **R2** (3 tes): data nyata dari **3 service** (status dan riwayat dari db_lamaran, nama/email/skill dari db_pencari, judul lowongan dan perusahaan dari db_lowongan); pihak lain → 403; tanpa login → 401; ID tidak ada → 404. Suite **resilience** (3 tes): service-pencari mati → 503 tanpa field `seeker`/`job`/`application`; service-lowongan lambat → 503 (upstream 504) dalam waktu < 3 detik dengan timeout 1 detik. Unit test komposisi (2 tes). | **PASS** |
| 3 | **Database terpisah per microservice** | Tiga container MySQL 8.4 (`mysql-pencari`, `mysql-lowongan`, `mysql-lamaran`), masing-masing dengan **satu** database dan user sendiri (`pencari_user`, dst.). Tiga Prisma schema dan migrasi terpisah; client di-generate ke `apps/<service>/generated/prisma` (tidak ada shared client). Referensi lintas service (`seeker_id`, `vacancy_id`, `company_id`) hanya berupa logical reference tanpa foreign key. | `apps/*/prisma/schema.prisma`, `apps/*/prisma/migrations/`, `docker-compose.yml` | Suite **R3** (9 tes): setiap DB hanya berisi tabelnya sendiri (diverifikasi lewat `information_schema`); setiap server MySQL hanya punya satu DB aplikasi; tidak ada FK lintas service di db_lamaran; `pencari_user` ditolak saat mengakses atau membuat `db_lowongan`; data tersimpan di DB yang benar; password tersimpan sebagai hash bcrypt (cost 10), bukan plaintext. Health melaporkan `DATABASE()` yang berbeda per service. | **PASS** |
| 4a | **JWT** | Gateway satu-satunya penerbit JWT (HS256, `iss=lowonganku-gateway`, kedaluwarsa 1 jam). Service hanya memverifikasi kredensial (bcrypt). `JwtAuthGuard` global; endpoint publik ditandai `@Public()`. Password tidak pernah dikembalikan. | `POST /api/v1/{pencari,perusahaan}/{register,login}`, `GET /api/v1/auth/me`, `apps/api-gateway/src/auth/*` | Suite **R4a** (9 tes): register/login mengembalikan token tanpa field password; payload JWT berisi role dan sub yang benar; password salah → 401; akun pencari di login perusahaan → 401; tanpa token atau token rusak → 401; token ditandatangani secret lain → 401. Unit test `JwtAuthGuard` (4 tes). | **PASS** |
| 4b | **Tepat 2 role utama + RBAC** | Enum `Role` hanya berisi `PENCARI` dan `PERUSAHAAN`; `SERVICE` hanya untuk komunikasi mesin internal dan tidak pernah ada di JWT publik. `RolesGuard` dengan `@Roles()`. Ownership dicek di service: `seekerId` dan `companyId` diambil dari token, field identitas di body ditolak (400). | `@Roles(...)` di seluruh controller gateway; `@AllowRoles(...)` di service | Role `ADMIN` bertanda tangan valid → 401. PENCARI membuat lowongan → 403. PERUSAHAAN B mengubah atau menghapus lowongan A → 403. `seekerId` atau `companyId` di body → 400. Pencari B membaca lamaran A → 403. Perusahaan B mengubah status lamaran A → 403. Perusahaan hanya bisa melihat profil pencari yang melamar ke lowongannya. Unit test `RolesGuard` (3 tes). | **PASS** |
| 4c | **REST** | REST lengkap lewat gateway: auth, profil, pendidikan, keahlian, CV, perusahaan, kategori, CRUD lowongan (soft delete), lamaran, dan status dengan transisi tervalidasi serta riwayat. `ValidationPipe` (whitelist + forbidNonWhitelisted), error JSON konsisten, logging request. | Lihat daftar endpoint di README | Suite **R4b** (12 tes) mencakup CRUD lowongan, validasi 400, lamaran (201/409/403/404), isolasi daftar lamaran, transisi status (PENDING→ACCEPTED ditolak, status final terkunci, riwayat `PENDING→REVIEWED→ACCEPTED`), dan soft delete. | **PASS** |
| 4d | **GraphQL** | Apollo Server 5, code-first, di Gateway `/graphql`. Resolver hanya memanggil REST internal service, tanpa akses DB. Guard JWT/role yang sama berlaku. | Query `lowonganList`, `lowongan(id)`, `profilPencari(id?)`, `lamaranLengkap(id)`; field resolver `Lowongan.perusahaan`, `Lamaran.pencari`, `Lamaran.lowongan` | Suite **R4c** (5 tes): ketiga query berhasil; `lamaranLengkap` mengambil data dari 3 service dalam satu request; tanpa token → error; perusahaan lain → error "tidak berhak". | **PASS** |
| 5 | **API Versioning /v1 dan /v2** | NestJS URI versioning. **Perubahan kontrak nyata (breaking):** `GET /api/v1/lowongan` mengembalikan *array datar* dengan `companyName` (string) serta header `Deprecation: true` dan `Link: successor-version`. `GET /api/v2/lowongan` mengembalikan *envelope* `{ data, meta: { page, limit, total, totalPages } }` dengan objek `company { id, name, city }` dan `salary { min, max, currency }` bersarang. | `apps/api-gateway/src/rest/lowongan.controller.ts`, `lowongan.mapper.ts` | Suite **R5** (3 tes): v1 berupa array, `company` tidak ada, header `X-API-Version: 1`; v2 berupa objek, `companyName` tidak ada, `salary` bersarang, header `X-API-Version: 2`; `/api/v3` → 404. | **PASS** |

### Ringkasan hasil

| Jenis uji | Mode | Hasil |
|---|---|---|
| API compliance (R1–R5 + soft delete) | Docker Compose penuh | **48/48 lolos** |
| API compliance (R1–R5 + soft delete) | Development lokal | **48/48 lolos** |
| Resilience endpoint komposisi | Development lokal | **3/3 lolos** |
| Unit test (`service-lamaran`, `api-gateway`) | n/a | **22/22 lolos** |
| Build TypeScript (lib + 4 app) | n/a | **0 error** |
| Scan rahasia di file yang akan di-commit | n/a | `.env` di-ignore, tidak ada secret yang bocor |

## Batasan dan deviasi yang diketahui (jujur)

Bagian ini **tidak** termasuk lima persyaratan resmi. Item di sini belum dikerjakan atau sengaja disederhanakan.

| Item | Status | Catatan |
|---|---|---|
| Frontend React (Phase 5) | **Belum dibuat** | Diprioritaskan setelah kelima persyaratan backend lolos |
| Upload file CV | Disederhanakan | CV disimpan sebagai `title` + `fileUrl`, belum ada upload multipart |
| `libs/guards`, `libs/dto`, `libs/contracts` | Digabung | Semuanya ada di `libs/common` agar build monorepo sederhana. DTO publik ada di gateway, DTO internal di masing-masing service |
| DataLoader GraphQL | Belum | Field resolver memanggil service per item (potensi N+1 untuk daftar besar) |
| Uji resilience di mode Compose | Hanya mode dev | Spec menyalakan instance tambahan di host, sehingga membutuhkan mode dev |
| Dokumen akademik (ERD, use case, flowchart) | Belum lengkap | Laporan ini dan README sudah ada; dokumen lainnya menyusul |
| Port Gateway di mesin pengembang | 3100 | Port 3000 dipakai container lain (`wisataku-gateway`). Bisa dikonfigurasi lewat `GATEWAY_PORT` (default 3000) |
| Plugin `@apollo/server-plugin-landing-page-graphql-playground` | Peer warning | Dipaksa oleh `@nestjs/apollo` 13; playground dimatikan. Diatasi dengan `.npmrc legacy-peer-deps=true` |
