// QA browser end-to-end LowonganKu: Chrome headless dengan profil TERPISAH (tidak menyentuh profil
// pengguna) dikendalikan lewat Chrome DevTools Protocol. Tanpa dependensi tambahan (Node >= 22).
// Prasyarat: stack backend (Gateway :3100) dan Vite (:5173) berjalan.
// Pemakaian: npm run qa:chrome -w web [-- <folderOutput>]   (CHROME_PATH untuk lokasi Chrome lain)
// Membuat akun uji baru (domain uji.local) setiap kali dijalankan; hanya untuk database development.
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const OUT = process.argv[2] ?? join(tmpdir(), 'lowonganku-chrome-qa');
const APP = 'http://localhost:5173';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT = 9333;
console.log('Output:', OUT);
mkdirSync(join(OUT, 'shots'), { recursive: true });
setTimeout(() => { console.log('WATCHDOG: berhenti setelah 7 menit'); console.log(JSON.stringify(results.map(r=>r.flow+':'+r.ok))); process.exit(2); }, 420000).unref?.();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const consoleIssues = [];
const record = (flow, ok, detail = '') => { results.push({ flow, ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'}  ${flow}${detail ? ' — ' + detail : ''}`); };

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(OUT, 'profile')}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });

async function waitHttp() {
  for (let i = 0; i < 50; i++) { try { return await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); } catch { await sleep(200); } }
  throw new Error('Chrome tidak bisa dihubungi');
}

class Tab {
  static async open(name) {
    const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const tab = new Tab(name, t.webSocketDebuggerUrl);
    await tab.ready;
    allTabs.push(tab);
    await tab.send('Page.enable'); await tab.send('Runtime.enable'); await tab.send('Log.enable');
    return tab;
  }
  constructor(name, url) {
    this.name = name; this.id = 0; this.pending = new Map();
    this.ws = new WebSocket(url);
    this.ready = new Promise((r) => this.ws.addEventListener('open', r));
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) { const { res, rej } = this.pending.get(m.id); this.pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); return; }
      if (m.method === 'Runtime.exceptionThrown') consoleIssues.push(`[${this.name}] exception: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
      if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) consoleIssues.push(`[${this.name}] console.${m.params.type}: ${m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300)}`);
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') consoleIssues.push(`[${this.name}] log: ${m.params.entry.text} ${m.params.entry.url ?? ''}`.slice(0, 300));
    });
  }
  send(method, params = {}) {
    const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => {
      const t = setTimeout(() => { this.pending.delete(id); rej(new Error(`CDP timeout: ${method}`)); }, 20000);
      this.pending.set(id, { res: (v) => { clearTimeout(t); res(v); }, rej: (e) => { clearTimeout(t); rej(e); } });
    });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  async waitFor(expr, label, timeout = 15000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { try { if (await this.eval(`!!(${expr})`)) return true; } catch { /* sedang navigasi */ } await sleep(150); }
    throw new Error(`timeout menunggu: ${label}`);
  }
  async go(path) {
    await this.send('Page.bringToFront');
    await this.send('Page.navigate', { url: APP + path });
    await this.waitFor(`document.readyState === 'complete' && !!document.querySelector('#root')?.children.length`, `muat ${path}`);
    await sleep(300);
  }
  path() { return this.eval('location.pathname + location.search'); }
  async viewport(width, height, mobile = false) { await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await sleep(250); }
  async shot(file, full = false) {
    await this.send('Page.bringToFront');
    const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
    writeFileSync(join(OUT, 'shots', file), Buffer.from(r.data, 'base64'));
  }
  // Isi field berdasarkan teks <label> (sama seperti yang dilihat pengguna).
  fill(label, value) {
    return this.eval(`(() => {
      const norm = (s) => s.replace(/\\*/g, '').replace(/\\s+/g, ' ').trim();
      const lab = [...document.querySelectorAll('label')].find((l) => norm(l.textContent).startsWith(${JSON.stringify(label)}));
      if (!lab) throw new Error('label tidak ditemukan: ' + ${JSON.stringify(label)});
      const el = lab.control ?? document.getElementById(lab.htmlFor);
      if (!el) throw new Error('kontrol tidak ditemukan: ' + ${JSON.stringify(label)});
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement : el instanceof HTMLSelectElement ? HTMLSelectElement : HTMLInputElement;
      Object.getOwnPropertyDescriptor(proto.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
  }
  click(text, selector = 'button, a, [role=tab], [role=menuitem]') {
    return this.eval(`(() => {
      const els = [...document.querySelectorAll(${JSON.stringify(selector)})].filter((e) => e.offsetParent !== null || e.getClientRects().length);
      const el = els.find((e) => e.textContent.replace(/\\s+/g, ' ').trim() === ${JSON.stringify(text)}) ?? els.find((e) => e.textContent.replace(/\\s+/g, ' ').trim().startsWith(${JSON.stringify(text)})) ?? els.find((e) => e.textContent.replace(/\\s+/g, ' ').trim().includes(${JSON.stringify(text)}));
      if (!el) throw new Error('elemen tidak ditemukan: ' + ${JSON.stringify(text)});
      el.click(); return true;
    })()`);
  }
  hasText(t) { return this.eval(`document.body.innerText.includes(${JSON.stringify(t)})`); }
  // Bandingkan dengan lebar layar SEBENARNYA (clientWidth). Di emulasi mobile, innerWidth ikut melebar
  // ketika konten meluap, sehingga scrollWidth <= innerWidth selalu benar dan overflow tidak terdeteksi.
  noOverflow() {
    return this.eval(`(() => {
      const vw = document.documentElement.clientWidth;
      // .hero-scene dan .compare: gambar dekoratif yang sengaja lebih besar dari bingkainya dan dipotong; lebar halaman tetap dicek.
      if (document.documentElement.scrollWidth > vw + 1) return false;
      return [...document.querySelectorAll('body *')]
        .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('.overflow-x-auto, .hero-scene, .compare'); })
        .every((e) => e.getBoundingClientRect().right <= vw + 1);
    })()`);
  }
}

const allTabs = [];
async function step(flow, fn) {
  try { const d = await fn(); record(flow, true, d ?? ''); } catch (e) {
    record(flow, false, e.message);
    const n = flow.split('.')[0];
    for (const t of allTabs) {
      try {
        await t.shot(`FAIL-${n}-${t.name}.png`, true);
        const info = await t.eval(`location.pathname + ' | ' + document.body.innerText.replace(/\\s+/g, ' ').slice(0, 400)`);
        console.log(`    [${t.name}] ${info}`);
      } catch { /* abaikan */ }
    }
  }
}

const run = Date.now().toString(36);
const PASSWORD = `Qa-${run}-Aa1!`;
const jobTitle = `Staf Admin QA ${run}`;
let vacancyId;

try {
  await waitHttp();
  const guest = await Tab.open('tamu');
  await guest.viewport(1280, 800);

  await step('1. Landing page publik', async () => {
    await guest.go('/');
    await guest.waitFor(`document.querySelector('h1')`, 'hero');
    await guest.shot('01-landing-desktop.png', true);
    return await guest.eval(`document.querySelector('h1').innerText.slice(0, 80)`);
  });

  await step('2. Daftar lowongan publik (v2) + filter URL', async () => {
    await guest.go('/lowongan');
    await guest.waitFor(`!document.querySelector('[aria-busy=true]') && (document.body.innerText.includes('lowongan') )`, 'daftar');
    await sleep(800);
    await guest.shot('02-lowongan-desktop.png', true);
    await guest.go('/lowongan?q=zzzz-tidak-ada-' + run);
    await guest.waitFor(`document.body.innerText.match(/tidak ditemukan|Tidak ada|belum ada/i)`, 'empty state');
    await guest.shot('02b-lowongan-kosong.png');
    return 'empty state tampil untuk pencarian tanpa hasil';
  });

  await step('3. Guard: tamu ke /pencari diarahkan ke /masuk?next=', async () => {
    await guest.go('/pencari/lamaran');
    await guest.waitFor(`location.pathname === '/masuk'`, 'redirect masuk');
    const p = await guest.path();
    if (!p.includes('next=%2Fpencari%2Flamaran') && !p.includes('next=/pencari/lamaran')) throw new Error('next hilang: ' + p);
    await guest.shot('03-masuk.png');
    return p;
  });

  // ---------- Perusahaan ----------
  const co = await Tab.open('perusahaan');
  await co.viewport(1280, 800);
  await step('4. Registrasi perusahaan via UI', async () => {
    await co.go('/daftar');
    await co.click('Perusahaan', '[role=tab]');
    await co.waitFor(`[...document.querySelectorAll('label')].some((l) => l.textContent.includes('Nama perusahaan'))`, 'form perusahaan');
    await co.fill('Nama perusahaan', `CV Maju QA ${run}`);
    await co.fill('Industri', 'Perdagangan');
    await co.fill('Kota', 'Mataram');
    await co.fill('Nama penanggung jawab', 'Rina QA');
    await co.fill('Email', `hr.qa.${run}@uji.local`);
    await co.fill('Password', PASSWORD);
    await co.fill('Ulangi password', PASSWORD);
    await co.shot('04-daftar-perusahaan.png');
    await co.click('Daftarkan perusahaan');
    await co.waitFor(`location.pathname === '/perusahaan'`, 'dashboard perusahaan');
    await co.waitFor(`document.body.innerText.includes('CV Maju QA')`, 'nama perusahaan di dashboard');
    await sleep(600);
    await co.shot('04b-dashboard-perusahaan.png', true);
    const stored = await co.eval(`sessionStorage.getItem('lowonganku.session')`);
    if (stored.includes(PASSWORD)) throw new Error('password tersimpan!');
    if (await co.eval(`localStorage.length`) > 0 && (await co.eval(`JSON.stringify(localStorage)`)).includes('ey')) throw new Error('token di localStorage');
    return 'role PERUSAHAAN dari respons server; token di sessionStorage, password tidak disimpan';
  });

  await step('5. Validasi form lowongan (client) lalu pasang lowongan', async () => {
    await co.go('/perusahaan/lowongan/baru');
    await co.waitFor(`document.body.innerText.includes('Pasang lowongan baru')`, 'form');
    await co.click('Pasang', 'button[type=submit]');
    await co.waitFor(`document.body.innerText.includes('Judul minimal 3 karakter')`, 'pesan validasi');
    await co.shot('05a-form-validasi.png', true);
    await co.fill('Judul posisi', jobTitle);
    await co.fill('Lokasi kerja', 'Mataram');
    await co.waitFor(`document.querySelector('select option[value]:not([value=""])')`, 'kategori');
    await co.eval(`(() => { const s=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.text==='Pilih kategori')); const o=[...s.options].find(o=>o.value); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(s,o.value); s.dispatchEvent(new Event('change',{bubbles:true})); })()`);
    await co.fill('Deskripsi pekerjaan', 'Mengelola administrasi kantor, arsip, dan korespondensi harian.');
    await co.fill('Keterangan', 'Menguasai Microsoft Office');
    await co.fill('Minimum', '7000000');
    await co.fill('Maksimum', '3000000');
    await co.click('Pasang', 'button[type=submit]');
    await co.waitFor(`document.body.innerText.includes('Gaji maksimum harus')`, 'validasi gaji');
    await co.fill('Maksimum', '9000000');
    await co.click('Pasang', 'button[type=submit]');
    await co.waitFor(`location.pathname === '/perusahaan/lowongan'`, 'kembali ke daftar');
    await co.waitFor(`document.body.innerText.includes(${JSON.stringify(jobTitle)})`, 'lowongan muncul');
    await sleep(400);
    await co.shot('05b-kelola-lowongan.png', true);
    vacancyId = await co.eval(`(async () => { const t = JSON.parse(sessionStorage.getItem('lowonganku.session')).token; const r = await fetch('http://localhost:3100/api/v1/lowongan/saya', { headers: { Authorization: 'Bearer ' + t } }); return (await r.json()).find((j) => j.title === ${JSON.stringify(jobTitle)}).id; })()`);
    return 'vacancyId ' + vacancyId;
  });

  await step('6. Edit lowongan memuat data lama & menyimpan', async () => {
    await co.go(`/perusahaan/lowongan/${vacancyId}/edit`);
    await co.waitFor(`[...document.querySelectorAll('input')].some((i) => i.value === ${JSON.stringify(jobTitle)})`, 'nilai lama');
    await co.fill('Maksimum', '9500000');
    await co.click('Simpan', 'button[type=submit]');
    await co.waitFor(`location.pathname === '/perusahaan/lowongan'`, 'tersimpan');
    return 'gaji maksimum diubah ke 9.500.000';
  });

  await step('7. Lowongan tampil di halaman publik + detail', async () => {
    await guest.go('/lowongan?q=' + encodeURIComponent(jobTitle));
    await guest.waitFor(`document.body.innerText.includes(${JSON.stringify(jobTitle)})`, 'di daftar publik');
    await guest.go('/lowongan/' + vacancyId);
    await guest.waitFor(`document.body.innerText.includes('Menguasai Microsoft Office')`, 'detail + persyaratan');
    await guest.shot('07-detail-publik.png', true);
    if (!(await guest.hasText('Masuk untuk melamar'))) throw new Error('CTA tamu tidak sesuai');
    return 'CTA tamu: "Masuk untuk melamar"';
  });

  // ---------- Pencari ----------
  const sk = await Tab.open('pencari');
  await sk.viewport(1280, 800);
  await step('8. Registrasi pencari via UI → profil', async () => {
    await sk.go('/daftar');
    await sk.waitFor(`[...document.querySelectorAll('label')].some((l) => l.textContent.includes('Nama lengkap'))`, 'form');
    await sk.fill('Nama lengkap', 'Andi QA');
    await sk.fill('Email', `andi.qa.${run}@uji.local`);
    await sk.fill('Password', PASSWORD);
    await sk.fill('Ulangi password', PASSWORD + 'x');
    await sk.click('Buat akun', 'button[type=submit]');
    await sk.waitFor(`document.body.innerText.includes('Konfirmasi password tidak sama')`, 'validasi konfirmasi');
    await sk.fill('Ulangi password', PASSWORD);
    await sk.click('Buat akun', 'button[type=submit]');
    await sk.waitFor(`location.pathname === '/pencari/profil'`, 'halaman profil');
    return 'diarahkan ke /pencari/profil';
  });

  await step('9. Lengkapi profil, pendidikan, keahlian, CV', async () => {
    await sk.waitFor(`document.body.innerText.includes('Simpan profil')`, 'form profil');
    await sk.fill('Nomor telepon', '081234567890');
    await sk.fill('Kota', 'Mataram');
    await sk.fill('Ringkasan diri', 'Teliti, rapi, dan berpengalaman administrasi.');
    await sk.click('Simpan profil');
    await sk.waitFor(`document.body.innerText.match(/Profil (disimpan|diperbarui)/)`, 'toast profil');
    await sk.fill('Nama keahlian', 'Microsoft Excel');
    await sk.eval(`(() => { const f = [...document.querySelectorAll('label')].find((l) => l.textContent.includes('Nama keahlian')).control.form; f.requestSubmit(); })()`);
    await sk.waitFor(`[...document.querySelectorAll('#keahlian *')].some((e) => e.children.length === 0 && e.textContent.includes('Microsoft Excel'))`, 'keahlian tampil');
    await sk.fill('Judul CV', 'CV Andi 2026');
    // Berkas bukan PDF ditolak di form, lalu PDF sungguhan diunggah.
    const attach = (name, type) => sk.eval(`(() => {
      const el = document.querySelector('#cv input[type=file]');
      const dt = new DataTransfer();
      dt.items.add(new File(['%PDF-1.4\\n%%EOF'], '${name}', { type: '${type}' }));
      el.files = dt.files;
      el.dispatchEvent(new Event('change', { bubbles: true }));
    })()`);
    await attach('foto.png', 'image/png');
    await sk.click('Unggah CV');
    await sk.waitFor(`document.querySelector('#cv').innerText.includes('Berkas harus berformat PDF')`, 'validasi jenis berkas');
    await attach('cv-andi.pdf', 'application/pdf');
    await sk.click('Unggah CV');
    await sk.waitFor(`document.querySelector('#cv')?.innerText.includes('CV Andi 2026') && document.querySelector('#cv').innerText.includes('cv-andi.pdf')`, 'CV tampil');
    await sk.waitFor(`!document.querySelector('#cv input[type=file]').files.length && !document.querySelector('#cv form input:not([type])')?.value`, 'form CV kosong setelah unggah');
    await sk.fill('Judul CV', 'Portofolio Andi');
    await sk.click('Tautan', '#cv button');
    await sk.waitFor(`document.querySelector('#cv input[type=url]')`, 'form tautan');
    await sk.fill('Tautan CV', 'https://example.com/porto-andi');
    await sk.click('Tambah CV');
    await sk.waitFor(`document.querySelector('#cv')?.innerText.includes('Portofolio Andi')`, 'CV tautan tampil');
    await sk.click('Tambah', '#pendidikan button');
    await sk.waitFor(`document.querySelector('[role=dialog]')`, 'modal pendidikan');
    await sk.fill('Institusi', 'STMIK Lombok');
    await sk.fill('Jurusan', 'Sistem Informasi');
    await sk.fill('Tahun mulai', '2020');
    await sk.fill('Tahun selesai', '2024');
    await sk.shot('09a-modal-pendidikan.png');
    await sk.click('Simpan', '[role=dialog] button[type=submit]');
    await sk.waitFor(`!document.querySelector('[role=dialog]') && document.querySelector('#pendidikan')?.innerText.includes('STMIK Lombok')`, 'pendidikan tampil');
    await sleep(400);
    await sk.shot('09b-profil-pencari.png', true);
    return 'profil + 1 pendidikan + 1 keahlian + CV PDF + CV tautan tersimpan via API';
  });

  await step('10. Guard role: pencari membuka /perusahaan → kembali ke /pencari', async () => {
    await sk.go('/perusahaan/lowongan');
    await sk.waitFor(`location.pathname === '/pencari'`, 'redirect role');
    return 'diarahkan ke /pencari';
  });

  let applicationPath;
  await step('11. Melamar lowongan dengan CV + surat lamaran', async () => {
    await sk.go(`/pencari/lowongan/${vacancyId}`);
    await sk.waitFor(`document.body.innerText.includes('Lamar sekarang')`, 'tombol lamar');
    await sk.click('Lamar sekarang');
    await sk.waitFor(`document.querySelector('[role=dialog]')`, 'modal lamar');
    await sk.fill('Surat lamaran (opsional)', 'Saya siap bergabung dan belajar cepat.');
    await sk.shot('11a-modal-lamar.png');
    await sk.click('Kirim lamaran');
    await sk.waitFor(`/^\\/pencari\\/lamaran\\/.+/.test(location.pathname)`, 'detail lamaran');
    await sk.waitFor(`document.body.innerText.includes('Menunggu')`, 'status Menunggu');
    applicationPath = await sk.path();
    await sleep(400);
    await sk.shot('11b-detail-lamaran-pencari.png', true);
    await sk.go(`/pencari/lowongan/${vacancyId}`);
    await sk.waitFor(`document.body.innerText.match(/sudah melamar/i)`, 'status sudah melamar');
    return applicationPath;
  });

  await step('12. Perusahaan: daftar pelamar → detail → ubah status', async () => {
    await co.go(`/perusahaan/pelamar?vacancyId=${vacancyId}`);
    await co.waitFor(`document.body.innerText.includes('Andi QA')`, 'pelamar (GraphQL enrichment)');
    await co.shot('12a-daftar-pelamar.png', true);
    await co.click('Andi QA', 'a');
    await co.waitFor(`document.body.innerText.includes('Tandai sedang ditinjau')`, 'panel status');
    if (!(await co.hasText('STMIK Lombok')) || !(await co.hasText('CV Andi 2026'))) throw new Error('profil/CV pelamar tidak tampil');
    await co.fill('Catatan untuk pelamar (opsional)', 'Lolos seleksi berkas.');
    await co.click('Tandai sedang ditinjau');
    await co.waitFor(`document.querySelector('[role=dialog]')`, 'konfirmasi');
    await co.click('Ya, ubah status');
    await co.waitFor(`document.body.innerText.includes('Terima pelamar')`, 'opsi berikutnya');
    await co.click('Terima pelamar');
    await co.waitFor(`document.querySelector('[role=dialog]')?.innerText.includes('final')`, 'peringatan final');
    await co.click('Ya, ubah status');
    await co.waitFor(`document.body.innerText.includes('bersifat final')`, 'status final');
    await sleep(400);
    await co.shot('12b-detail-pelamar-diterima.png', true);
    return 'PENDING → REVIEWED → ACCEPTED; tombol hilang di status final';
  });

  await step('13. Pencari melihat status & riwayat terbaru', async () => {
    await sk.go(applicationPath);
    await sk.waitFor(`document.body.innerText.includes('Diterima') && document.body.innerText.includes('Lolos seleksi berkas.')`, 'status Diterima + catatan');
    await sk.shot('13-pencari-diterima.png', true);
    await sk.go('/pencari/lamaran');
    await sk.waitFor(`document.body.innerText.includes(${JSON.stringify(jobTitle)})`, 'daftar lamaran');
    await sk.go('/pencari');
    await sk.waitFor(`document.body.innerText.includes('Andi')`, 'dashboard');
    await sleep(600);
    await sk.shot('13b-dashboard-pencari.png', true);
    return 'status Diterima + catatan perusahaan tampil';
  });

  await step('14. Sesi kedaluwarsa/dimanipulasi → logout otomatis', async () => {
    const t = await Tab.open('manipulasi');
    await t.go('/');
    await t.eval(`sessionStorage.setItem('lowonganku.session', JSON.stringify({ token: 'eyJhbGciOiJIUzI1NiJ9.' + btoa(JSON.stringify({ sub: 'x', role: 'PERUSAHAAN', exp: Math.floor(Date.now()/1000) + 3600 })).replace(/=+$/,'') + '.palsu', user: { id: 'x', email: 'x@x.x', role: 'PERUSAHAAN' } }))`);
    await t.go('/perusahaan');
    await t.waitFor(`location.pathname === '/masuk'`, 'ditolak server');
    const left = await t.eval(`sessionStorage.getItem('lowonganku.session')`);
    if (left) throw new Error('sesi palsu masih tersimpan');
    return 'token palsu ditolak /auth/me → sesi dihapus → /masuk';
  });

  await step('15. Logout via menu pengguna', async () => {
    await sk.go('/pencari');
    await sk.click('Andi', 'button');
    await sk.waitFor(`document.querySelector('[role=menu]')`, 'menu terbuka');
    await sk.click('Keluar', '[role=menu] button, [role=menu] [role=menuitem]');
    await sk.waitFor(`!sessionStorage.getItem('lowonganku.session')`, 'sesi hilang');
    await sk.go('/pencari');
    await sk.waitFor(`location.pathname === '/masuk'`, 'akses ditolak setelah logout');
    return 'sesi dihapus; dashboard tidak dapat diakses lagi';
  });

  // ---------- Responsif ----------
  await step('16. Responsif mobile 375px & tablet 768px (tanpa scroll horizontal)', async () => {
    const pages = [['/', 'landing'], ['/lowongan', 'lowongan'], ['/lowongan/' + vacancyId, 'detail'], ['/masuk', 'masuk'], ['/daftar', 'daftar']];
    const dash = [['/perusahaan', 'dash-perusahaan'], ['/perusahaan/lowongan', 'kelola'], ['/perusahaan/lowongan/baru', 'form-lowongan'], ['/perusahaan/pelamar', 'pelamar']];
    const bad = [];
    for (const [w, h, tag] of [[375, 812, 'mobile'], [768, 1024, 'tablet']]) {
      await guest.viewport(w, h, w < 500); await co.viewport(w, h, w < 500);
      for (const [p, n] of pages) { await guest.go(p); await sleep(500); if (!(await guest.noOverflow())) bad.push(`${tag}:${p}`); await guest.shot(`16-${tag}-${n}.png`, true); }
      for (const [p, n] of dash) { await co.go(p); await sleep(600); if (!(await co.noOverflow())) bad.push(`${tag}:${p}`); await co.shot(`16-${tag}-${n}.png`, true); }
    }
    await co.viewport(375, 812, true); await co.go('/perusahaan');
    await co.click('Buka menu', 'button[aria-label]').catch(() => co.eval(`document.querySelector('button[aria-label*="menu" i]').click()`));
    await sleep(400);
    await co.shot('16-mobile-drawer.png');
    if (bad.length) throw new Error('overflow horizontal: ' + bad.join(', '));
    return `${(pages.length + dash.length) * 2} tampilan dicek, tidak ada overflow`;
  });

  await step('17. Halaman 404', async () => {
    await guest.viewport(1280, 800); await guest.go('/halaman-tidak-ada');
    await guest.waitFor(`document.body.innerText.match(/tidak ditemukan/i)`, '404');
    return 'NotFoundPage tampil';
  });
} catch (e) {
  record('runner', false, e.stack);
} finally {
  writeFileSync(join(OUT, 'report.json'), JSON.stringify({ results, consoleIssues }, null, 2));
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} PASS`);
  console.log(`Console issues (${consoleIssues.length}):`); consoleIssues.slice(0, 40).forEach((c) => console.log('  ' + c));
  chrome.kill();
  process.exit(results.every((r) => r.ok) ? 0 : 1);
}
