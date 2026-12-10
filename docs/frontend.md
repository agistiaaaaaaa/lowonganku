# Frontend LowonganKu (`apps/web`)

Aplikasi web untuk pencari kerja dan perusahaan. Semua data berasal dari **API Gateway**
(`VITE_API_URL`, default lokal `http://localhost:3100`); frontend **tidak pernah** memanggil
service 3001–3003 secara langsung dan **tidak memakai data dummy**.

## Stack

| Kebutuhan | Pilihan |
|---|---|
| UI & build | React 19 + TypeScript (strict), Vite 8 |
| Styling | Tailwind CSS v4 (`@theme` token di `src/styles/index.css`), font Inter + Plus Jakarta Sans |
| Routing | React Router 7 (library mode), halaman dashboard di-*lazy-load* per role |
| Data server | TanStack Query 5 (cache, invalidasi setelah mutasi, tanpa retry untuk 4xx) |
| HTTP | Axios (interceptor Bearer + penanganan 401) dan klien GraphQL ringan |
| Form | React Hook Form + Zod (aturan mengikuti DTO Gateway) |
| Ikon | lucide-react |
| Test | Vitest 4 + Testing Library + jsdom; integrasi ke Gateway sungguhan; QA Chrome via CDP |

## Struktur

```
apps/web/src
├─ app/            providers (Query, Router, Toast, Auth), layouts (publik & dashboard), router + guard
├─ components/
│  ├─ ui/          design system: Button, Input/Select/Textarea/Field, Card, Badge, Modal, Dropdown,
│  │               Avatar, Loading/Skeleton, EmptyState, ErrorState, Toast, Pagination
│  ├─ common/      Logo, PageHeader, JobCard, StatCard, StatusTimeline, ConfirmDialog
│  └─ navigation/  Navbar (menu mobile), UserMenu, Footer
├─ features/       logika per domain: auth, jobs, seeker, company, applications (hooks TanStack Query)
├─ pages/          public, auth, seeker, company
├─ services/       satu modul per kelompok endpoint Gateway (api-client, auth, jobs, seeker, company, applications)
├─ types/api.ts    tipe respons diverifikasi terhadap respons Gateway yang sebenarnya
└─ utils/          jwt, token-store, format (label status, gaji, tanggal)
```

## Peta halaman

| Rute | Akses | Endpoint Gateway yang dipakai |
|---|---|---|
| `/` | publik | `GET /api/v2/lowongan`, `GET /api/v1/kategori` |
| `/lowongan`, `/lowongan/:id` | publik | `GET /api/v2/lowongan` (filter `q`, `kategori`, `lokasi`, `tipe`, paginasi di URL), `GET /api/v1/lowongan/:id` |
| `/masuk`, `/daftar` | tamu | `POST /api/v1/{pencari,perusahaan}/login`, `POST /api/v1/{pencari,perusahaan}/register` |
| `/pencari` | PENCARI | `GET /api/v1/pencari/profil`, `GET /api/v1/lamaran` (statistik per status) + GraphQL |
| `/pencari/profil` | PENCARI | `PUT /pencari/profil`, CRUD `/pencari/pendidikan`, `/pencari/keahlian`, `/pencari/cv` |
| `/pencari/lowongan[/:id]` | PENCARI | sama dengan publik + `POST /api/v1/lamaran` (pilih CV, surat lamaran) |
| `/pencari/lamaran[/:id]` | PENCARI | `GET /api/v1/lamaran`, `GET /api/v1/lamaran/:id/lengkap` (riwayat status) |
| `/perusahaan` | PERUSAHAAN | `GET /api/v1/lowongan/saya`, `GET /api/v1/lamaran` |
| `/perusahaan/profil` | PERUSAHAAN | `GET/PUT /api/v1/perusahaan/profil` |
| `/perusahaan/lowongan` | PERUSAHAAN | `GET /lowongan/saya`, `PUT /lowongan/:id` (buka/tutup), `DELETE /lowongan/:id` |
| `/perusahaan/lowongan/baru`, `/:id/edit` | PERUSAHAAN | `POST /api/v1/lowongan`, `PUT /api/v1/lowongan/:id` |
| `/perusahaan/pelamar[/:id]` | PERUSAHAAN | `GET /api/v1/lamaran?vacancyId&status`, `/lamaran/:id/lengkap`, `GET /pencari/:id`, `PATCH /lamaran/:id/status` |

Daftar lamaran dari `GET /lamaran` hanya berisi ID; judul lowongan dan nama pelamar dilengkapi dengan
**satu** request GraphQL ber-alias (`a0: lamaranLengkap(id: $id0) {...}`), bukan N request REST.

## Keamanan & sesi

- **Penyimpanan token.** Gateway mengembalikan JWT di body JSON dan tidak mendukung cookie HttpOnly,
  sehingga token disimpan di `sessionStorage` (hilang saat tab ditutup, tidak dibagi antartab) dengan
  cache memori. Password tidak pernah disimpan. Mengubah ke cookie HttpOnly memerlukan perubahan
  kontrak API sehingga tidak dilakukan tanpa persetujuan.
- **Role dari server.** Saat aplikasi dimuat, sesi tersimpan diverifikasi lewat `GET /api/v1/auth/me`;
  role yang dipakai guard berasal dari respons ini, bukan dari isi `sessionStorage` (diuji dengan
  memanipulasi role tersimpan).
- **Kedaluwarsa.** Token yang `exp`-nya lewat tidak dipakai; logout otomatis dijadwalkan tepat saat
  token kedaluwarsa; respons 401 untuk request bertoken menghapus sesi dan mengarahkan ke `/masuk`.
- **Redirect aman.** `?next=` hanya menerima path internal (`//evil.com`, `https://…`, `/\evil` ditolak)
  dan hanya dipakai bila sesuai role.
- **Tautan eksternal** (CV, situs perusahaan) dibuka dengan `rel="noopener noreferrer"`.
- Image Docker menyajikan aplikasi lewat nginx dengan `X-Content-Type-Options`, `X-Frame-Options`,
  `Referrer-Policy`, dan fallback SPA.

## Aturan bisnis yang dicerminkan di UI

- Transisi status lamaran mengikuti backend: `PENDING → REVIEWED | REJECTED`,
  `REVIEWED → ACCEPTED | REJECTED`; `ACCEPTED`/`REJECTED` final. Tombol hanya menampilkan transisi
  yang sah, perubahan final meminta konfirmasi, dan pesan 400 dari server tetap ditampilkan.
- Pencari hanya dapat melamar lowongan berstatus `OPEN` dan satu kali per lowongan (409 ditangani).
- Setiap halaman memiliki state *loading* (skeleton), *error* (pesan server + tombol coba lagi;
  endpoint komposisi menampilkan service yang gagal), *empty*, dan *success* (toast).

## Keterbatasan (berasal dari kontrak backend saat ini)

1. CV berupa **tautan** (URL), bukan unggah berkas: backend belum menyediakan endpoint upload.
2. Saat mengedit lowongan, kategori, gaji, dan batas lamaran yang sudah terisi tidak dapat
   dikosongkan kembali (DTO update mengabaikan nilai kosong); UI memberi tahu hal ini.
3. Memperbarui persyaratan lowongan mengganti seluruh daftar persyaratan (perilaku backend).
4. Hapus lowongan bersifat *soft delete* (lowongan hilang dari daftar publik dan daftar perusahaan).
5. Bundle utama ±555 kB (±171 kB gzip); dashboard sudah dipisah per halaman.

## Menjalankan

```bash
npm install                      # dari root (workspaces)
cp apps/web/.env.example apps/web/.env   # VITE_API_URL=http://localhost:3100 (port Gateway Anda)
node scripts/dev.cjs             # backend: 3 service + Gateway
npm run dev -w web               # http://localhost:5173 (origin yang diizinkan CORS Gateway)
npm run build -w web             # build produksi ke apps/web/dist
```

Dengan Docker Compose, service `web` (port `WEB_PORT`, default 5173) dibangun dengan
`VITE_API_URL=http://localhost:${GATEWAY_PORT}`.

## Pengujian

| Perintah | Isi | Hasil terakhir |
|---|---|---|
| `npm run typecheck -w web` | TypeScript strict | lulus |
| `npm test -w web` | 35 test komponen/unit: guard role & manipulasi role, sesi kedaluwarsa, login (validasi, endpoint per role, error server, `?next=`), Modal (a11y, Esc, fokus), Pagination, Badge, ErrorState, util (JWT, gaji, `safeNext`, transisi status), `toApiError` | 35/35 |
| `npm run test:integration -w web` | 25 test memakai modul service frontend terhadap Gateway sungguhan: 10 alur + CORS | 25/25 |
| `npm run qa:chrome -w web` | Chrome headless (profil terpisah) via DevTools Protocol: 17 alur UI end-to-end + responsif 375/768 px + log console | 17/17 |

Bukti lengkap: [`docs/test-evidence/frontend/`](test-evidence/frontend/) (output perintah dan screenshot).

### 10 alur yang diuji

1. Registrasi pencari & perusahaan (role dari server; email duplikat 409).
2. Login per tipe akun, `/auth/me`, logout manual & otomatis (token palsu/kedaluwarsa).
3. Profil pencari: data diri, pendidikan, keahlian, CV.
4. Perusahaan: profil, pasang & edit lowongan (validasi gaji, persyaratan), proteksi kepemilikan (403).
5. Daftar lowongan publik v2 (`{data, meta}`), pencarian/filter, detail.
6. Melamar dengan CV dan surat lamaran; perusahaan tidak bisa melamar; lamaran ganda ditolak.
7. Daftar & detail lamaran (komposisi `/lengkap` + enrichment GraphQL).
8. Perusahaan melihat pelamar dan mengubah status `PENDING → REVIEWED → ACCEPTED` (final terkunci).
9. Pencari melihat status terbaru dan riwayat beserta catatan perusahaan.
10. Otorisasi role (guard UI & 403/401 API), tutup/hapus lowongan, CORS origin frontend.

### Temuan yang diperbaiki selama QA

- `GuestRoute` mengalihkan ke dashboard default segera setelah login/registrasi, mendahului navigasi
  halaman sehingga `?next=` dan tujuan `/pencari/profil` terabaikan. Kini hanya pengguna yang sudah
  login *saat membuka* halaman tamu yang dialihkan (ada test regresi).
- Header keamanan nginx tidak terkirim karena `add_header` di `location` menimpa level `server`.
- Placeholder pencarian terpotong di layar sempit; ikon kategori kini berbeda per kategori.
