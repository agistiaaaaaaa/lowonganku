// Audit responsif LowonganKu di Chrome headless (profil terpisah) via DevTools Protocol.
// Mengukur overflow horizontal, target sentuh kecil (mobile), teks terpotong, dan memotret setiap halaman
// pada 375, 390, 768, dan 1440 px, termasuk state interaktif (menu mobile, drawer, dropdown, modal).
// Prasyarat: Gateway + Vite aktif dan data demo sudah di-seed (node scripts/seed-demo.cjs).
// Pemakaian: npm run qa:responsive -w web [-- <folderOutput>]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const OUT = process.argv[2] ?? join(tmpdir(), 'lowonganku-responsive-qa');
const APP = process.env.APP_URL ?? 'http://localhost:5173';
const GW = process.env.GATEWAY_URL ?? 'http://localhost:3100';
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PASSWORD = process.env.DEMO_PASSWORD ?? 'DemoLowonganKu2026!';
const PORT = 9334;
const VIEWPORTS = [[375, 812, 'm375'], [390, 844, 'm390'], [768, 1024, 't768'], [1440, 900, 'd1440']];
mkdirSync(join(OUT, 'shots'), { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
setTimeout(() => { console.log('WATCHDOG: berhenti setelah 10 menit'); process.exit(2); }, 600000).unref();

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(OUT, 'profile')}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank'], { stdio: 'ignore' });

class Tab {
  static async open() {
    for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(200); } }
    const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
    const tab = new Tab(t.webSocketDebuggerUrl); await tab.ready;
    await tab.send('Page.enable'); await tab.send('Runtime.enable');
    return tab;
  }
  constructor(url) {
    this.id = 0; this.pending = new Map(); this.errors = [];
    this.ws = new WebSocket(url);
    this.ready = new Promise((r) => this.ws.addEventListener('open', r));
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) { const p = this.pending.get(m.id); this.pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
      if (m.method === 'Runtime.exceptionThrown') this.errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') this.errors.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
    });
  }
  send(method, params = {}) {
    const id = ++this.id; this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => { const t = setTimeout(() => rej(new Error(`CDP timeout ${method}`)), 20000); this.pending.set(id, { res: (v) => { clearTimeout(t); res(v); }, rej }); });
  }
  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  }
  async waitFor(expr, label, timeout = 15000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) { try { if (await this.eval(`!!(${expr})`)) return; } catch { /* navigasi */ } await sleep(150); }
    throw new Error(`timeout: ${label}`);
  }
  async go(path) {
    await this.send('Page.navigate', { url: APP + path });
    await this.waitFor(`document.readyState === 'complete' && document.querySelector('#root')?.children.length`, path);
    // tunggu data selesai dimuat: tidak ada skeleton/spinner
    await this.waitFor(`!document.querySelector('.animate-pulse, [aria-busy="true"], .animate-spin')`, `data ${path}`).catch(() => {});
    await sleep(350);
  }
  async viewport(w, h) { await this.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 }); await sleep(200); }
  async shot(file) { const r = await this.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }); writeFileSync(join(OUT, 'shots', file), Buffer.from(r.data, 'base64')); }
  click(sel) { return this.eval(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) throw new Error('tidak ada ${sel.replace(/'/g, '')}'); e.click(); return true; })()`); }
  clickText(text, sel = 'button, a') { return this.eval(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(sel)})].find((x) => x.getClientRects().length && x.textContent.replace(/\\s+/g,' ').trim().includes(${JSON.stringify(text)})); if (!e) throw new Error('tidak ada: ${text}'); e.click(); return true; })()`); }
  // Ukuran-ukuran kualitas tata letak
  measure(mobile) {
    return this.eval(`(() => {
      const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'; };
      const label = (e) => (e.getAttribute('aria-label') || e.textContent || e.getAttribute('placeholder') || e.tagName).replace(/\\s+/g, ' ').trim().slice(0, 40);
      // Lebar layar SEBENARNYA: di emulasi mobile innerWidth ikut melebar bila konten meluap, jadi tidak bisa dipakai.
      const vw = document.documentElement.clientWidth;
      const overflowX = Math.round(Math.max(...[...document.querySelectorAll('body *')].filter(vis).filter((e) => !e.closest('.overflow-x-auto, [data-scroll-x], .hero-scene, .compare')).map((e) => e.getBoundingClientRect().right), document.documentElement.scrollWidth, vw) - vw);
      const wide = overflowX > 1 ? [...document.querySelectorAll('body *')].filter((e) => vis(e) && !e.closest('.overflow-x-auto, [data-scroll-x], .hero-scene, .compare') && e.getBoundingClientRect().right > vw + 1 && ![...e.children].some((c) => c.getBoundingClientRect().right > vw + 1)).slice(0, 4).map((e) => e.tagName + '[' + String(e.className).slice(0, 60) + '] ' + (e.textContent || '').trim().slice(0, 25)) : [];
      const small = ${mobile} ? [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, [role=tab]')]
        .filter((e) => vis(e) && !e.closest('[aria-hidden=true]'))
        .filter((e) => { const r = e.getBoundingClientRect(); return r.height < 40 || r.width < 40; })
        .filter((e) => !(e.tagName === 'A' && e.closest('p, li') && getComputedStyle(e).display === 'inline'))
        .map((e) => { const r = e.getBoundingClientRect(); return label(e) + ' (' + Math.round(r.width) + 'x' + Math.round(r.height) + ')'; }) : [];
      const truncated = [...document.querySelectorAll('body *')].filter((e) => vis(e) && e.children.length === 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow === 'ellipsis').map((e) => e.textContent.trim().slice(0, 50));
      const clippedHeadings = [...document.querySelectorAll('h1, h2, h3')].filter((e) => vis(e) && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.trim().slice(0, 50));
      return { overflowX: Math.max(0, overflowX), wide, small: [...new Set(small)], truncated: [...new Set(truncated)], clippedHeadings };
    })()`);
  }
}

async function session(type, email) {
  const r = await fetch(`${GW}/api/v1/${type}/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: PASSWORD }) });
  if (!r.ok) throw new Error(`login demo ${email} gagal (${r.status}); jalankan node scripts/seed-demo.cjs`);
  const d = await r.json();
  return { token: d.accessToken, user: d.user };
}
async function api(path, s) { const r = await fetch(GW + path, { headers: s ? { authorization: `Bearer ${s.token}` } : {} }); return r.json(); }

const report = [];
let tab;
try {
  const seeker = await session('pencari', 'dewi.anggraini@demo.lowonganku.test');
  const company = await session('perusahaan', 'hrd.rinjani@demo.lowonganku.test');
  const pub = await api('/api/v2/lowongan?q=Frontend%20Developer');
  const jobId = pub.data[0].id;
  const notApplied = (await api('/api/v2/lowongan?q=Backend%20Developer')).data[0].id;
  const myApps = await api('/api/v1/lamaran?limit=1', seeker);
  const coApps = await api('/api/v1/lamaran?status=REVIEWED&limit=1', company);
  const coJobs = await api('/api/v1/lowongan/saya', company);

  const pages = [
    { role: null, path: '/', name: 'landing' },
    { role: null, path: '/', name: 'landing-menu', mobileOnly: true, act: (t) => t.click('header button[aria-controls], header button[aria-label*="menu" i]') },
    { role: null, path: '/lowongan', name: 'lowongan' },
    { role: null, path: `/lowongan/${jobId}`, name: 'detail' },
    { role: null, path: '/masuk', name: 'masuk' },
    { role: null, path: '/daftar?tipe=perusahaan', name: 'daftar-perusahaan' },
    { role: seeker, path: '/pencari', name: 'p-dashboard' },
    { role: seeker, path: '/pencari', name: 'p-drawer', mobileOrTablet: true, act: (t) => t.click('button[aria-label*="menu" i]') },
    { role: seeker, path: '/pencari', name: 'p-usermenu', act: (t) => t.click('button[aria-haspopup]') },
    { role: seeker, path: '/pencari/profil', name: 'p-profil' },
    { role: seeker, path: '/pencari/profil', name: 'p-modal-pendidikan', act: (t) => t.clickText('Tambah', '#pendidikan button') },
    { role: seeker, path: '/pencari/lowongan', name: 'p-lowongan' },
    { role: seeker, path: `/pencari/lowongan/${notApplied}`, name: 'p-modal-lamar', act: (t) => t.clickText('Lamar sekarang') },
    { role: seeker, path: '/pencari/lamaran', name: 'p-lamaran' },
    { role: seeker, path: `/pencari/lamaran/${myApps.items[0].id}`, name: 'p-lamaran-detail' },
    { role: company, path: '/perusahaan', name: 'c-dashboard' },
    { role: company, path: '/perusahaan/profil', name: 'c-profil' },
    { role: company, path: '/perusahaan/lowongan', name: 'c-lowongan' },
    { role: company, path: '/perusahaan/lowongan', name: 'c-dropdown-aksi', act: (t) => t.click('main button[aria-haspopup]') },
    { role: company, path: '/perusahaan/lowongan/baru', name: 'c-form-baru' },
    { role: company, path: `/perusahaan/lowongan/${coJobs[0].id}/edit`, name: 'c-form-edit' },
    { role: company, path: '/perusahaan/pelamar', name: 'c-pelamar' },
    { role: company, path: `/perusahaan/pelamar/${coApps.items[0].id}`, name: 'c-pelamar-detail' },
    { role: company, path: `/perusahaan/pelamar/${coApps.items[0].id}`, name: 'c-konfirmasi-status', act: (t) => t.clickText('Terima pelamar') },
  ];

  tab = await Tab.open();
  await tab.go('/');
  let current = 'none';
  for (const [w, h, tag] of VIEWPORTS) {
    await tab.viewport(w, h);
    for (const p of pages) {
      if (p.mobileOnly && w >= 768) continue;
      if (p.mobileOrTablet && w >= 1024) continue;
      const who = p.role ? p.role.user.role : 'tamu';
      if (who !== current) {
        await tab.eval(p.role ? `sessionStorage.setItem('lowonganku.session', ${JSON.stringify(JSON.stringify(p.role))})` : `sessionStorage.clear()`);
        current = who;
      }
      let error = null;
      try {
        await tab.go(p.path);
        if (p.act) { await p.act(tab); await sleep(450); }
      } catch (e) { error = e.message; }
      const m = await tab.measure(w < 600).catch((e) => ({ error: e.message }));
      await tab.shot(`${tag}-${p.name}.png`);
      const issues = [m.overflowX ? `overflow ${m.overflowX}px ${m.wide.join(',')}` : null, m.small?.length ? `target kecil: ${m.small.join(' | ')}` : null,
        m.truncated?.length ? `terpotong: ${m.truncated.join(' | ')}` : null, m.clippedHeadings?.length ? `heading terpotong: ${m.clippedHeadings.join(' | ')}` : null, error].filter(Boolean);
      report.push({ viewport: tag, page: p.name, issues });
      console.log(`${issues.length ? 'CEK ' : 'OK  '} ${tag.padEnd(6)} ${p.name.padEnd(22)} ${issues.join(' ; ')}`);
    }
  }
  if (tab.errors.length) console.log('\nError console:', [...new Set(tab.errors)].slice(0, 10));
} catch (e) {
  console.log('RUNNER ERROR', e.stack);
} finally {
  writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  const bad = report.filter((r) => r.issues.length);
  console.log(`\n${report.length - bad.length}/${report.length} tampilan tanpa temuan. Output: ${OUT}`);
  chrome.kill();
  process.exit(0);
}
