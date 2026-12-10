#!/usr/bin/env node
/** Pemakaian: node scripts/run.cjs <app> <perintah...>  (dijalankan di folder apps/<app>) */
const { spawnSync } = require('child_process');
const path = require('path');
const { serviceEnv } = require('./env.cjs');

const [app, ...cmd] = process.argv.slice(2);
const r = spawnSync(cmd.join(' '), {
  cwd: path.join(__dirname, '..', 'apps', app),
  env: { ...process.env, ...serviceEnv(app) },
  stdio: 'inherit',
  shell: true,
});
process.exit(r.status ?? 1);
