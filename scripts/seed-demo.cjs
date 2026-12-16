#!/usr/bin/env node
/**
 * Seed DATA DEMO LowonganKu melalui API Gateway (bukan SQL langsung): semua data melewati validasi,
 * RBAC, dan aturan bisnis yang sama dengan pengguna sungguhan.
 *
 *   node scripts/seed-demo.cjs                 # Gateway dari GATEWAY_URL, atau http://localhost:${GATEWAY_PORT}
 *
 * Idempoten: aman dijalankan berulang kali tanpa menggandakan data.
 *   - akun: login dulu, registrasi hanya jika belum ada;
 *   - profil/perusahaan: PUT (menimpa dengan nilai yang sama);
 *   - pendidikan/keahlian/CV: hanya ditambahkan jika belum ada (dicocokkan per institusi/nama/judul);
 *   - lowongan: dicocokkan per judul di perusahaan yang sama, lalu diperbarui;
 *   - lamaran: dilewati jika sudah ada (409); status hanya dimajukan mengikuti transisi backend.
 *
 * Akun demo memakai domain demo.lowonganku.test (TLD .test tidak pernah dipakai di internet) dan
 * TIDAK cocok dengan pola data QA di scripts/qa-data.cjs, sehingga reset QA tidak menyentuhnya.
 * Password demo (khusus development): DEMO_PASSWORD, default di bawah. Jangan dipakai di production.
 * Nama perusahaan dan orang bersifat fiktif.
 */
const fs = require('fs');
const path = require('path');

const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'DemoLowonganKu2026!';
const DOMAIN = 'demo.lowonganku.test';

function gatewayUrl() {
  if (process.env.GATEWAY_URL) return process.env.GATEWAY_URL.replace(/\/$/, '');
  let port = '3000';
  try {
    const m = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').match(/^GATEWAY_PORT=(\d+)/m);
    if (m) port = m[1];
  } catch { /* .env opsional */ }
  return `http://localhost:${port}`;
}
const GW = gatewayUrl();

async function call(method, url, body, token) {
  const res = await fetch(GW + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  return { status: res.status, data };
}
async function must(method, url, body, token, ok = [200, 201, 204]) {
  const r = await call(method, url, body, token);
  if (!ok.includes(r.status)) throw new Error(`${method} ${url} -> ${r.status}: ${JSON.stringify(r.data?.message ?? r.data)}`);
  return r.data;
}

/** Batas lamaran relatif terhadap hari seed dijalankan, agar data demo tidak kedaluwarsa. */
const inDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// ------------------------------------------------------------------ data
const COMPANIES = [
  {
    key: 'rinjani', email: `hrd.rinjani@${DOMAIN}`, fullName: 'Lalu Ahmad Fauzi',
    profile: { name: 'PT Rinjani Digital Solusi', industry: 'Teknologi Informasi', city: 'Mataram', address: 'Jl. Udayana No. 18, Mataram',
      website: 'https://rinjanidigital.demo.lowonganku.test',
      description: 'Software house lokal yang membangun sistem informasi untuk pemerintah daerah, sekolah, dan UMKM di Nusa Tenggara Barat.' },
  },
  {
    key: 'senggigi', email: `hrd.senggigi@${DOMAIN}`, fullName: 'Ni Made Ayu Lestari',
    profile: { name: 'PT Senggigi Bayu Hospitality', industry: 'Pariwisata & Perhotelan', city: 'Lombok Barat', address: 'Jl. Raya Senggigi Km 8, Batu Layar',
      description: 'Pengelola resor butik 64 kamar di kawasan Senggigi dengan layanan restoran, spa, dan perjalanan wisata ke Gili.' },
  },
  {
    key: 'sasak', email: `sdm.sasakmakmur@${DOMAIN}`, fullName: 'Baiq Nurul Hidayati',
    profile: { name: 'Koperasi Sasak Makmur Sejahtera', industry: 'Keuangan', city: 'Lombok Tengah', address: 'Jl. Gajah Mada No. 7, Praya',
      description: 'Koperasi simpan pinjam yang melayani lebih dari 3.000 anggota pelaku usaha mikro di Lombok Tengah dan Lombok Timur.' },
  },
  {
    key: 'selaparang', email: `rekrutmen.cahaya@${DOMAIN}`, fullName: 'Muhammad Zainul Majdi',
    profile: { name: 'Yayasan Pendidikan Cahaya Selaparang', industry: 'Pendidikan', city: 'Lombok Timur', address: 'Jl. TGH Zainuddin Abdul Madjid No. 21, Selong',
      description: 'Yayasan yang menaungi SD, SMP, dan SMK swasta dengan total 1.200 siswa di Lombok Timur.' },
  },
  {
    key: 'mandalika', email: `hrd.mandalika@${DOMAIN}`, fullName: 'I Komang Adi Saputra',
    profile: { name: 'CV Mandalika Logistik Nusantara', industry: 'Logistik', city: 'Lombok Tengah', address: 'Jl. Bypass BIL–Mandalika, Pujut',
      description: 'Penyedia jasa pergudangan dan distribusi barang untuk hotel, ritel, dan proyek konstruksi di kawasan Mandalika.' },
  },
  {
    key: 'gili', email: `halo@${DOMAIN}`, fullName: 'Rizky Pratama Putra',
    profile: { name: 'PT Gili Kreasi Pemasaran', industry: 'Pemasaran', city: 'Mataram', address: 'Jl. Pejanggik No. 45, Cakranegara',
      description: 'Agensi pemasaran digital yang menangani merek pariwisata, kuliner, dan UMKM NTB di media sosial dan marketplace.' },
  },
];

const VACANCIES = [
  { company: 'rinjani', category: 'teknologi-informasi', title: 'Frontend Developer (React)', location: 'Mataram', employmentType: 'FULL_TIME',
    salaryMin: 5000000, salaryMax: 8000000, deadline: inDays(46), status: 'OPEN',
    description: 'Mengembangkan antarmuka aplikasi web untuk klien pemerintah daerah dan sekolah. Bekerja bersama tim backend dan desainer dalam sprint dua mingguan, menulis kode yang teruji, dan menjaga performa aplikasi di perangkat bergerak.',
    requirements: [['SKILL', 'Menguasai React dan TypeScript'], ['SKILL', 'Terbiasa dengan REST API dan Git'], ['EDUCATION', 'Minimal D3 Teknik Informatika atau setara'], ['EXPERIENCE', 'Pengalaman 1 tahun (fresh graduate dengan portofolio dipertimbangkan)']] },
  { company: 'rinjani', category: 'teknologi-informasi', title: 'Backend Developer (Node.js)', location: 'Mataram', employmentType: 'FULL_TIME',
    salaryMin: 6000000, salaryMax: 9500000, deadline: inDays(46), status: 'OPEN',
    description: 'Merancang dan memelihara layanan backend berbasis Node.js dan MySQL, termasuk integrasi pembayaran dan pelaporan. Bertanggung jawab atas keamanan API, dokumentasi, dan pemantauan sistem produksi.',
    requirements: [['SKILL', 'Node.js (NestJS/Express) dan MySQL'], ['SKILL', 'Memahami autentikasi JWT dan desain REST API'], ['EXPERIENCE', 'Pengalaman 2 tahun sebagai backend developer']] },
  { company: 'rinjani', category: 'teknologi-informasi', title: 'Magang IT Support', location: 'Mataram', employmentType: 'INTERNSHIP',
    salaryMin: 1500000, salaryMax: 2000000, deadline: inDays(61), status: 'OPEN',
    description: 'Program magang 6 bulan untuk membantu instalasi perangkat, jaringan kantor, dan dukungan pengguna di lokasi klien sekitar Mataram.',
    requirements: [['EDUCATION', 'Mahasiswa tingkat akhir atau lulusan SMK TKJ'], ['OTHER', 'Memiliki SIM C dan kendaraan sendiri']] },
  { company: 'senggigi', category: 'pariwisata-perhotelan', title: 'Front Office Agent', location: 'Senggigi, Lombok Barat', employmentType: 'FULL_TIME',
    salaryMin: 3200000, salaryMax: 4200000, deadline: inDays(30), status: 'OPEN',
    description: 'Melayani check-in dan check-out tamu, menangani reservasi, serta memberikan informasi wisata di sekitar Senggigi dan Gili. Bekerja dalam sistem shift termasuk akhir pekan.',
    requirements: [['SKILL', 'Bahasa Inggris lisan aktif'], ['EDUCATION', 'Minimal D3 Perhotelan/Pariwisata'], ['OTHER', 'Bersedia bekerja shift']] },
  { company: 'senggigi', category: 'pariwisata-perhotelan', title: 'Cook Helper', location: 'Senggigi, Lombok Barat', employmentType: 'CONTRACT',
    salaryMin: 2800000, salaryMax: 3300000, deadline: inDays(35), status: 'OPEN',
    description: 'Membantu chef menyiapkan bahan, menjaga kebersihan dapur sesuai standar HACCP, dan mendukung operasional restoran pada jam sibuk. Kontrak 12 bulan dengan peluang perpanjangan.',
    requirements: [['EDUCATION', 'Lulusan SMK Tata Boga diutamakan'], ['OTHER', 'Sehat jasmani dan rohani']] },
  { company: 'sasak', category: 'keuangan-akuntansi', title: 'Staf Akuntansi', location: 'Praya, Lombok Tengah', employmentType: 'FULL_TIME',
    salaryMin: 3500000, salaryMax: 5000000, deadline: inDays(40), status: 'OPEN',
    description: 'Menyusun jurnal harian, rekonsiliasi kas dan bank, serta laporan keuangan bulanan koperasi. Mendukung persiapan Rapat Anggota Tahunan dan audit eksternal.',
    requirements: [['EDUCATION', 'S1 Akuntansi'], ['SKILL', 'Mahir Microsoft Excel (pivot, VLOOKUP)'], ['EXPERIENCE', 'Pengalaman di lembaga keuangan menjadi nilai tambah']] },
  { company: 'sasak', category: 'administrasi', title: 'Staf Administrasi Kredit', location: 'Praya, Lombok Tengah', employmentType: 'FULL_TIME',
    salaryMin: 3000000, salaryMax: 3800000, deadline: inDays(51), status: 'OPEN',
    description: 'Memverifikasi kelengkapan berkas pengajuan pinjaman anggota, mengarsipkan dokumen, dan menginput data ke sistem informasi koperasi.',
    requirements: [['EDUCATION', 'Minimal D3 semua jurusan'], ['SKILL', 'Teliti dan terbiasa dengan pengolahan data']] },
  { company: 'selaparang', category: 'pendidikan', title: 'Guru Matematika SMP', location: 'Selong, Lombok Timur', employmentType: 'FULL_TIME',
    salaryMin: 3000000, salaryMax: 4000000, deadline: inDays(25), status: 'OPEN',
    description: 'Mengajar Matematika kelas VII–IX dengan Kurikulum Merdeka, menyusun modul ajar, dan membimbing siswa untuk olimpiade sains tingkat kabupaten.',
    requirements: [['EDUCATION', 'S1 Pendidikan Matematika'], ['OTHER', 'Memiliki sertifikat pendidik menjadi nilai tambah']] },
  { company: 'selaparang', category: 'pendidikan', title: 'Tenaga Administrasi Sekolah', location: 'Selong, Lombok Timur', employmentType: 'PART_TIME',
    salaryMin: 1800000, salaryMax: 2300000, deadline: inDays(45), status: 'OPEN',
    description: 'Mengelola data siswa di Dapodik, surat-menyurat, dan administrasi keuangan sekolah pada hari Senin–Sabtu pukul 07.00–12.00.',
    requirements: [['SKILL', 'Terbiasa dengan aplikasi Dapodik'], ['EDUCATION', 'Minimal SMA/SMK']] },
  { company: 'mandalika', category: 'operasional', title: 'Kepala Gudang', location: 'Pujut, Lombok Tengah', employmentType: 'FULL_TIME',
    salaryMin: 4500000, salaryMax: 6500000, deadline: inDays(46), status: 'OPEN',
    description: 'Memimpin tim gudang 8 orang, mengatur penerimaan dan pengiriman barang, serta memastikan akurasi stok melalui stock opname bulanan.',
    requirements: [['EXPERIENCE', 'Pengalaman 3 tahun di pergudangan, 1 tahun sebagai supervisor'], ['SKILL', 'Memahami sistem FIFO dan aplikasi WMS']] },
  { company: 'mandalika', category: 'operasional', title: 'Driver Pengiriman', location: 'Lombok Tengah', employmentType: 'CONTRACT',
    salaryMin: 3000000, salaryMax: 3600000, deadline: inDays(14), status: 'CLOSED',
    description: 'Mengantar barang ke hotel dan proyek di kawasan Mandalika dan Kuta menggunakan kendaraan operasional perusahaan.',
    requirements: [['OTHER', 'Memiliki SIM B1 aktif'], ['OTHER', 'Mengenal rute Lombok Tengah dan Lombok Barat']] },
  { company: 'gili', category: 'penjualan-pemasaran', title: 'Digital Marketing Specialist', location: 'Mataram', employmentType: 'FULL_TIME',
    salaryMin: 4500000, salaryMax: 7000000, deadline: inDays(56), status: 'OPEN',
    description: 'Merencanakan dan menjalankan kampanye iklan berbayar di Meta dan Google untuk klien pariwisata, menganalisis performa, dan menyusun laporan bulanan.',
    requirements: [['SKILL', 'Meta Ads dan Google Ads'], ['SKILL', 'Google Analytics 4'], ['EXPERIENCE', 'Portofolio kampanye minimal 1 tahun']] },
  { company: 'gili', category: 'penjualan-pemasaran', title: 'Content Creator Freelance', location: 'Mataram (hybrid)', employmentType: 'FREELANCE',
    salaryMin: 2500000, salaryMax: 4000000, deadline: inDays(74), status: 'OPEN',
    description: 'Membuat konten foto dan video pendek untuk akun media sosial klien kuliner dan wisata di Lombok, minimal 12 konten per bulan.',
    requirements: [['SKILL', 'Mahir CapCut atau Adobe Premiere'], ['OTHER', 'Memiliki portofolio media sosial']] },
  { company: 'gili', category: 'penjualan-pemasaran', title: 'Account Executive', location: 'Mataram', employmentType: 'FULL_TIME',
    salaryMin: 4000000, salaryMax: 6000000, deadline: inDays(89), status: 'DRAFT',
    description: 'Menjalin hubungan dengan klien baru dan mengelola kebutuhan klien yang ada. (Draf: belum dipublikasikan.)',
    requirements: [['EXPERIENCE', 'Pengalaman penjualan B2B 2 tahun']] },
];

const SEEKERS = [
  { key: 'dewi', email: `dewi.anggraini@${DOMAIN}`, fullName: 'Dewi Anggraini',
    profile: { phone: '081805123456', city: 'Mataram', address: 'Jl. Majapahit, Ampenan', birthDate: '2001-04-12',
      summary: 'Lulusan S1 Teknik Informatika Universitas Mataram. Membangun beberapa aplikasi web dengan React dan TypeScript selama kuliah dan magang. Senang bekerja dalam tim dan belajar teknologi baru.' },
    educations: [{ institution: 'Universitas Mataram', level: 'S1', major: 'Teknik Informatika', startYear: 2019, endYear: 2023, gpa: 3.62 }],
    skills: [['React', 'ADVANCED'], ['TypeScript', 'INTERMEDIATE'], ['Tailwind CSS', 'INTERMEDIATE'], ['Git', 'INTERMEDIATE']],
    resume: { title: 'CV Dewi Anggraini 2026', fileUrl: `https://cv.${DOMAIN}/dewi-anggraini.pdf` } },
  { key: 'gede', email: `gede.wirawan@${DOMAIN}`, fullName: 'I Gede Wirawan',
    profile: { phone: '081917234567', city: 'Mataram', birthDate: '1998-09-03',
      summary: 'Backend developer dengan pengalaman 3 tahun membangun API untuk aplikasi koperasi dan e-commerce lokal.' },
    educations: [{ institution: 'Universitas Bumigora', level: 'S1', major: 'Ilmu Komputer', startYear: 2016, endYear: 2020, gpa: 3.41 }],
    skills: [['Node.js', 'ADVANCED'], ['MySQL', 'ADVANCED'], ['Docker', 'INTERMEDIATE']],
    resume: { title: 'CV Gede Wirawan', fileUrl: `https://cv.${DOMAIN}/gede-wirawan.pdf` } },
  { key: 'hj', email: `baiq.rahmawati@${DOMAIN}`, fullName: 'Baiq Rahmawati',
    profile: { phone: '087765345678', city: 'Lombok Tengah', address: 'Desa Sukarara, Jonggat', birthDate: '1999-12-20',
      summary: 'Sarjana Akuntansi dengan pengalaman 2 tahun sebagai staf keuangan di lembaga keuangan mikro.' },
    educations: [{ institution: 'Universitas Muhammadiyah Mataram', level: 'S1', major: 'Akuntansi', startYear: 2017, endYear: 2021, gpa: 3.55 }],
    skills: [['Microsoft Excel', 'EXPERT'], ['Akuntansi Koperasi', 'ADVANCED']],
    resume: { title: 'CV Baiq Rahmawati', fileUrl: `https://cv.${DOMAIN}/baiq-rahmawati.pdf` } },
  { key: 'ayu', email: `komang.ayu@${DOMAIN}`, fullName: 'Komang Ayu Pradnyani',
    profile: { phone: '081338456789', city: 'Lombok Barat', birthDate: '2002-06-08',
      summary: 'Lulusan D3 Perhotelan dengan pengalaman magang di resor Gili Trawangan. Fasih berbahasa Inggris.' },
    educations: [{ institution: 'Politeknik Pariwisata Lombok', level: 'D3', major: 'Divisi Kamar', startYear: 2020, endYear: 2023 }],
    skills: [['Bahasa Inggris', 'ADVANCED'], ['Pelayanan Tamu', 'ADVANCED']],
    resume: { title: 'CV Komang Ayu', fileUrl: `https://cv.${DOMAIN}/komang-ayu.pdf` } },
  { key: 'hamdi', email: `hamdi.saputra@${DOMAIN}`, fullName: 'Hamdi Saputra',
    profile: { phone: '085937567890', city: 'Lombok Timur', birthDate: '1997-02-17',
      summary: 'Guru Matematika berpengalaman 4 tahun di SMP swasta, pembina olimpiade tingkat kabupaten.' },
    educations: [{ institution: 'Universitas Hamzanwadi', level: 'S1', major: 'Pendidikan Matematika', startYear: 2015, endYear: 2019, gpa: 3.7 }],
    skills: [['Kurikulum Merdeka', 'ADVANCED'], ['Microsoft Excel', 'INTERMEDIATE']],
    resume: { title: 'CV Hamdi Saputra', fileUrl: `https://cv.${DOMAIN}/hamdi-saputra.pdf` } },
];

// status target mengikuti transisi backend: PENDING -> REVIEWED -> ACCEPTED, atau -> REJECTED
const APPLICATIONS = [
  { seeker: 'dewi', vacancy: 'Frontend Developer (React)', cover: 'Saya tertarik bergabung dengan PT Rinjani Digital Solusi untuk membangun aplikasi layanan publik di NTB.', path: [['REVIEWED', 'Profil sesuai. Jadwal wawancara teknis akan dikirim melalui email.']] },
  { seeker: 'dewi', vacancy: 'Digital Marketing Specialist', cover: 'Saya ingin mengembangkan kemampuan pemasaran digital, khususnya untuk sektor pariwisata Lombok.', path: [] },
  { seeker: 'gede', vacancy: 'Backend Developer (Node.js)', cover: 'Pengalaman saya membangun API koperasi relevan dengan kebutuhan posisi ini.', path: [['REVIEWED', 'Lolos seleksi berkas.'], ['ACCEPTED', 'Selamat! Silakan hadir untuk penandatanganan kontrak pada 5 Januari 2027.']] },
  { seeker: 'gede', vacancy: 'Frontend Developer (React)', cover: 'Saya juga memiliki pengalaman React untuk dashboard internal.', path: [['REJECTED', 'Terima kasih. Kami mencari kandidat dengan fokus utama frontend.']] },
  { seeker: 'hj', vacancy: 'Staf Akuntansi', cover: 'Pengalaman saya di lembaga keuangan mikro sejalan dengan kebutuhan koperasi.', path: [['REVIEWED', 'Silakan mengikuti tes tertulis pada Senin pukul 09.00 WITA.']] },
  { seeker: 'hj', vacancy: 'Staf Administrasi Kredit', cover: 'Saya teliti dalam pengelolaan dokumen dan data anggota.', path: [] },
  { seeker: 'ayu', vacancy: 'Front Office Agent', cover: 'Pengalaman magang di resor Gili Trawangan membekali saya untuk melayani tamu mancanegara.', path: [['REVIEWED', 'Wawancara dengan Front Office Manager dijadwalkan pekan depan.'], ['ACCEPTED', 'Selamat bergabung! Orientasi dimulai 2 Januari 2027.']] },
  { seeker: 'hamdi', vacancy: 'Guru Matematika SMP', cover: 'Saya berpengalaman membina siswa olimpiade dan menerapkan Kurikulum Merdeka.', path: [] },
  { seeker: 'hamdi', vacancy: 'Tenaga Administrasi Sekolah', cover: 'Saya terbiasa mengelola Dapodik di sekolah sebelumnya.', path: [['REJECTED', 'Posisi telah terisi oleh kandidat internal.']] },
];

const NEXT = { PENDING: ['REVIEWED', 'REJECTED'], REVIEWED: ['ACCEPTED', 'REJECTED'], ACCEPTED: [], REJECTED: [] };

// ------------------------------------------------------------------ helpers
async function account(type, acc, register) {
  const login = await call('POST', `/api/v1/${type}/login`, { email: acc.email, password: DEMO_PASSWORD });
  if (login.status === 200 || login.status === 201) return { ...login.data, created: false };
  if (login.status !== 401) throw new Error(`login ${acc.email} -> ${login.status}`);
  const reg = await must('POST', `/api/v1/${type}/register`, { email: acc.email, password: DEMO_PASSWORD, ...register });
  return { ...reg, created: true };
}

const stats = { akun_dibuat: 0, akun_ada: 0, lowongan_dibuat: 0, lowongan_diperbarui: 0, lamaran_dibuat: 0, lamaran_ada: 0, status_diubah: 0 };

async function main() {
  const health = await call('GET', '/api/v1/health');
  if (health.status !== 200) throw new Error(`Gateway ${GW} tidak sehat (${health.status})`);
  console.log(`Gateway: ${GW}`);

  const categories = await must('GET', '/api/v1/kategori');
  const catId = (slug) => {
    const c = categories.find((x) => x.slug === slug);
    if (!c) throw new Error(`kategori ${slug} tidak ada (jalankan seed kategori service-lowongan)`);
    return c.id;
  };

  // Perusahaan & lowongan
  const companyToken = {};
  const vacancyByTitle = {};
  for (const c of COMPANIES) {
    const a = await account('perusahaan', c, { fullName: c.fullName, companyName: c.profile.name, city: c.profile.city, industry: c.profile.industry });
    stats[a.created ? 'akun_dibuat' : 'akun_ada']++;
    companyToken[c.key] = a.accessToken;
    await must('PUT', '/api/v1/perusahaan/profil', c.profile, a.accessToken);
    const mine = await must('GET', '/api/v1/lowongan/saya', null, a.accessToken);
    for (const v of VACANCIES.filter((x) => x.company === c.key)) {
      const body = {
        title: v.title, description: v.description, location: v.location, employmentType: v.employmentType,
        categoryId: catId(v.category), salaryMin: v.salaryMin, salaryMax: v.salaryMax, deadline: v.deadline,
        requirements: v.requirements.map(([type, description]) => ({ type, description })),
        // lowongan yang akan dilamar harus OPEN saat melamar; status akhir diterapkan setelah lamaran dibuat
        status: v.status === 'DRAFT' ? 'DRAFT' : 'OPEN',
      };
      const existing = mine.find((m) => m.title === v.title);
      const saved = existing
        ? await must('PUT', `/api/v1/lowongan/${existing.id}`, body, a.accessToken)
        : await must('POST', '/api/v1/lowongan', body, a.accessToken);
      stats[existing ? 'lowongan_diperbarui' : 'lowongan_dibuat']++;
      vacancyByTitle[v.title] = { id: saved.id, company: c.key, finalStatus: v.status };
    }
  }

  // Pencari kerja, profil lengkap, lamaran
  for (const s of SEEKERS) {
    const a = await account('pencari', s, { fullName: s.fullName });
    stats[a.created ? 'akun_dibuat' : 'akun_ada']++;
    const t = a.accessToken;
    await must('PUT', '/api/v1/pencari/profil', { fullName: s.fullName, ...s.profile }, t);
    const profile = await must('GET', '/api/v1/pencari/profil', null, t);
    for (const e of s.educations) {
      if (!profile.educations.some((x) => x.institution === e.institution && x.level === e.level)) await must('POST', '/api/v1/pencari/pendidikan', e, t);
    }
    for (const [name, level] of s.skills) {
      if (!profile.skills.some((x) => x.name.toLowerCase() === name.toLowerCase())) await must('POST', '/api/v1/pencari/keahlian', { name, level }, t);
    }
    let resume = profile.resumes.find((r) => r.title === s.resume.title);
    if (!resume) resume = await must('POST', '/api/v1/pencari/resume', { ...s.resume, isPrimary: true }, t);

    for (const app of APPLICATIONS.filter((x) => x.seeker === s.key)) {
      const v = vacancyByTitle[app.vacancy];
      const r = await call('POST', '/api/v1/lamaran', { vacancyId: v.id, resumeId: resume.id, coverLetter: app.cover }, t);
      if (r.status === 201) stats.lamaran_dibuat++;
      else if (r.status === 409) stats.lamaran_ada++;
      else throw new Error(`lamar ${app.vacancy} -> ${r.status}: ${JSON.stringify(r.data?.message)}`);
      const list = await must('GET', `/api/v1/lamaran?vacancyId=${v.id}`, null, t);
      const appId = list.items[0].id;
      // majukan status sesuai jalur, hanya transisi yang sah
      let current = list.items[0].status;
      for (const [to, note] of app.path) {
        if (current === to || !NEXT[current].includes(to)) continue;
        await must('PATCH', `/api/v1/lamaran/${appId}/status`, { status: to, note }, companyToken[v.company]);
        current = to;
        stats.status_diubah++;
      }
    }
  }

  // Status akhir lowongan (mis. CLOSED) diterapkan setelah lamaran dibuat
  for (const [title, v] of Object.entries(vacancyByTitle)) {
    if (v.finalStatus === 'CLOSED') await must('PUT', `/api/v1/lowongan/${v.id}`, { status: 'CLOSED' }, companyToken[v.company]);
  }

  const pub = await must('GET', '/api/v2/lowongan?limit=50');
  console.log(JSON.stringify({ ...stats, lowongan_publik_open: pub.meta.total, perusahaan: COMPANIES.length, pencari: SEEKERS.length }, null, 2));
  console.log(`Akun demo: *@${DOMAIN} (password: DEMO_PASSWORD atau nilai default di skrip ini).`);
}

main().catch((e) => { console.error('Seed demo gagal:', e.message); process.exit(1); });
