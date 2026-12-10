/**
 * Memuat .env di root lalu menurunkan variabel per service untuk mode development lokal
 * (service berjalan dengan node di host, MySQL di container pada port 3311-3313).
 */
const fs = require('fs');
const path = require('path');

function loadRootEnv() {
  const file = path.join(__dirname, '..', '.env');
  if (!fs.existsSync(file)) throw new Error('.env tidak ditemukan. Salin .env.example ke .env terlebih dahulu.');
  const env = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
  return env;
}

function serviceEnv(app) {
  const e = { ...loadRootEnv(), ...process.env };
  const common = { INTERNAL_JWT_SECRET: e.INTERNAL_JWT_SECRET };
  const table = {
    'service-pencari': { PORT: '3001', DATABASE_URL: `mysql://pencari_user:${e.PENCARI_DB_PASSWORD}@127.0.0.1:3311/db_pencari` },
    'service-lowongan': { PORT: '3002', DATABASE_URL: `mysql://lowongan_user:${e.LOWONGAN_DB_PASSWORD}@127.0.0.1:3312/db_lowongan` },
    'service-lamaran': {
      PORT: '3003', DATABASE_URL: `mysql://lamaran_user:${e.LAMARAN_DB_PASSWORD}@127.0.0.1:3313/db_lamaran`,
      PENCARI_URL: e.PENCARI_URL ?? 'http://localhost:3001', LOWONGAN_URL: e.LOWONGAN_URL ?? 'http://localhost:3002',
    },
    'api-gateway': {
      PORT: e.GATEWAY_PORT ?? '3000', JWT_SECRET: e.JWT_SECRET, JWT_EXPIRES_IN: e.JWT_EXPIRES_IN ?? '1h', CORS_ORIGIN: e.CORS_ORIGIN,
      PENCARI_URL: e.PENCARI_URL, LOWONGAN_URL: e.LOWONGAN_URL, LAMARAN_URL: e.LAMARAN_URL,
    },
  };
  if (!table[app]) throw new Error(`App tidak dikenal: ${app}`);
  return { ...common, ...table[app] };
}

module.exports = { loadRootEnv, serviceEnv };
