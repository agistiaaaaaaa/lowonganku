#!/usr/bin/env node
/** Menjalankan 3 service + gateway (hasil build) di host dengan env masing-masing. */
const { spawn } = require('child_process');
const path = require('path');
const { serviceEnv } = require('./env.cjs');

const apps = ['service-pencari', 'service-lowongan', 'service-lamaran', 'api-gateway'];
const procs = apps.map((app) => {
  const p = spawn(process.execPath, ['dist/main.js'], {
    cwd: path.join(__dirname, '..', 'apps', app),
    env: { ...process.env, ...serviceEnv(app) },
  });
  const tag = `[${app}]`.padEnd(20);
  p.stdout.on('data', (d) => process.stdout.write(d.toString().replace(/^/gm, tag)));
  p.stderr.on('data', (d) => process.stderr.write(d.toString().replace(/^/gm, tag)));
  p.on('exit', (code) => console.log(`${tag} keluar dengan kode ${code}`));
  return p;
});
const stop = () => { procs.forEach((p) => p.kill()); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
