#!/usr/bin/env node
/**
 * Audit & reset data hasil pengujian (QA) di database DEVELOPMENT LowonganKu.
 *
 *   node scripts/qa-data.cjs            # dry-run: laporkan data QA dan dampaknya (tidak mengubah apa pun)
 *   node scripts/qa-data.cjs --apply    # hapus data QA (dalam transaksi per database)
 *
 * Data QA dikenali HANYA dari pola email yang dibuat oleh pengujian di repo ini:
 *   - tests/api/compliance.spec.ts, resilience.spec.ts : (budi|sari|x|r)<angka>@example.com,
 *                                                         hrd<angka>@contoh.co.id / @lain.co.id, r<angka>@pt.co.id
 *   - verifikasi manual kontrak API                      : audit<angka>@ex.com / @pt.com
 *   - apps/web integration test & QA Chrome              : *@uji.local
 * Data demo (scripts/seed-demo.cjs, domain demo.lowonganku.test) dan akun lain TIDAK cocok dengan pola ini.
 *
 * Keamanan:
 *   - hanya menyentuh container lokal compose project ini (lowonganku-mysql-*-1), tidak pernah production;
 *   - perusahaan dianggap QA hanya jika SEMUA akun employer-nya cocok pola QA;
 *   - dibatalkan jika ada lamaran yang menghubungkan data QA dengan akun/lowongan non-QA;
 *   - kategori (master data) tidak pernah disentuh;
 *   - password DB dibaca dari env container (tidak lewat argumen proses / log).
 */
const { execFileSync } = require('child_process');

const APPLY = process.argv.includes('--apply');
if (process.env.NODE_ENV === 'production') {
  console.error('Ditolak: NODE_ENV=production. Skrip ini hanya untuk database development.');
  process.exit(2);
}

const SEEKER_QA = '^((budi|sari|x|r)[0-9]+@example\\.com|audit[0-9]+@ex\\.com|[a-z0-9.]+@uji\\.local)$';
const EMPLOYER_QA = '^(hrd[0-9]+@(contoh|lain)\\.co\\.id|r[0-9]+@pt\\.co\\.id|audit[0-9]+@pt\\.com|[a-z0-9.]+@uji\\.local)$';

function sql(svc, statement) {
  try {
    const out = execFileSync('docker', ['exec', '-i', `lowonganku-mysql-${svc}-1`, 'sh', '-c',
      `MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysql -uroot --default-character-set=utf8mb4 -B -N db_${svc}`],
    { input: statement, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] });
    return out.trim().split('\n').filter(Boolean).map((l) => l.split('\t'));
  } catch (e) {
    throw new Error(`[db_${svc}] ${String(e.stderr || e.message).trim()}`);
  }
}
const list = (ids) => (ids.length ? ids.map((x) => `'${x.replace(/[^0-9a-f-]/gi, '')}'`).join(',') : "''");
const col = (rows) => rows.map((r) => r[0]);
const count = (svc, s) => Number(sql(svc, s)[0][0]);

// ---- 1. Identifikasi ----
const qaSeekers = col(sql('pencari', `SELECT id FROM users WHERE email REGEXP '${SEEKER_QA}'`));
const otherSeekers = count('pencari', `SELECT COUNT(*) FROM users WHERE NOT (email REGEXP '${SEEKER_QA}')`);
const qaCompanies = col(sql('lowongan', `SELECT company_id FROM employer_users GROUP BY company_id HAVING SUM(NOT (email REGEXP '${EMPLOYER_QA}')) = 0`));
const otherCompanies = count('lowongan', `SELECT COUNT(*) FROM companies WHERE id NOT IN (${list(qaCompanies)})`);
const qaVacancies = col(sql('lowongan', `SELECT id FROM job_vacancies WHERE company_id IN (${list(qaCompanies)})`));
const apps = sql('lamaran', 'SELECT id, seeker_id, vacancy_id, company_id FROM applications');
const isQaApp = ([, s, v, c]) => qaSeekers.includes(s) || qaVacancies.includes(v) || qaCompanies.includes(c);
const qaApps = apps.filter(isQaApp);
const mixed = qaApps.filter(([, s, v, c]) => !qaSeekers.includes(s) || !qaCompanies.includes(c) || !qaVacancies.includes(v));

const report = {
  db_pencari: {
    users: qaSeekers.length,
    seeker_profiles: count('pencari', `SELECT COUNT(*) FROM seeker_profiles WHERE user_id IN (${list(qaSeekers)})`),
    educations: count('pencari', `SELECT COUNT(*) FROM educations e JOIN seeker_profiles p ON p.id = e.profile_id WHERE p.user_id IN (${list(qaSeekers)})`),
    skills: count('pencari', `SELECT COUNT(*) FROM skills s JOIN seeker_profiles p ON p.id = s.profile_id WHERE p.user_id IN (${list(qaSeekers)})`),
    resumes: count('pencari', `SELECT COUNT(*) FROM resumes r JOIN seeker_profiles p ON p.id = r.profile_id WHERE p.user_id IN (${list(qaSeekers)})`),
    akun_lain_dipertahankan: otherSeekers,
  },
  db_lowongan: {
    companies: qaCompanies.length,
    employer_users: count('lowongan', `SELECT COUNT(*) FROM employer_users WHERE company_id IN (${list(qaCompanies)})`),
    job_vacancies: qaVacancies.length,
    job_requirements: count('lowongan', `SELECT COUNT(*) FROM job_requirements WHERE vacancy_id IN (${list(qaVacancies)})`),
    perusahaan_lain_dipertahankan: otherCompanies,
    job_categories_tidak_disentuh: count('lowongan', 'SELECT COUNT(*) FROM job_categories'),
  },
  db_lamaran: {
    applications: qaApps.length,
    application_histories: count('lamaran', `SELECT COUNT(*) FROM application_histories WHERE application_id IN (${list(qaApps.map((a) => a[0]))})`),
    lamaran_lain_dipertahankan: apps.length - qaApps.length,
  },
};

console.log(`Data QA ${APPLY ? '(akan dihapus)' : '(dry-run, tidak ada perubahan)'}:`);
console.log(JSON.stringify(report, null, 2));

if (mixed.length) {
  console.error(`\nDIBATALKAN: ${mixed.length} lamaran menghubungkan data QA dengan data non-QA. Periksa manual:`);
  mixed.forEach(([id]) => console.error('  application', id));
  process.exit(1);
}
if (!APPLY) {
  console.log('\nJalankan dengan --apply untuk menghapus data di atas.');
  process.exit(0);
}

// ---- 2. Hapus (anak dulu; FK cascade menangani tabel turunan dalam satu database) ----
const tx = (body) => `SET autocommit=0; START TRANSACTION; ${body} COMMIT;`;
sql('lamaran', tx(`DELETE FROM application_histories WHERE application_id IN (${list(qaApps.map((a) => a[0]))});
  DELETE FROM applications WHERE id IN (${list(qaApps.map((a) => a[0]))});`));
sql('lowongan', tx(`DELETE FROM job_requirements WHERE vacancy_id IN (${list(qaVacancies)});
  DELETE FROM job_vacancies WHERE id IN (${list(qaVacancies)});
  DELETE FROM employer_users WHERE company_id IN (${list(qaCompanies)});
  DELETE FROM companies WHERE id IN (${list(qaCompanies)});`));
sql('pencari', tx(`DELETE FROM users WHERE id IN (${list(qaSeekers)});`)); // cascade: profil, pendidikan, keahlian, CV

const left = {
  users_qa: count('pencari', `SELECT COUNT(*) FROM users WHERE email REGEXP '${SEEKER_QA}'`),
  employer_qa: count('lowongan', `SELECT COUNT(*) FROM employer_users WHERE email REGEXP '${EMPLOYER_QA}'`),
  lamaran_yatim: count('lamaran', `SELECT COUNT(*) FROM applications WHERE seeker_id IN (${list(qaSeekers)}) OR vacancy_id IN (${list(qaVacancies)})`),
  profil_yatim: count('pencari', 'SELECT COUNT(*) FROM seeker_profiles p LEFT JOIN users u ON u.id = p.user_id WHERE u.id IS NULL'),
};
console.log('\nSelesai. Sisa data QA:', JSON.stringify(left));
process.exit(Object.values(left).every((n) => n === 0) ? 0 : 1);
