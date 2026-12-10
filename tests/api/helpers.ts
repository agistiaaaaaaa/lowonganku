import { execFileSync } from 'child_process';
import * as jwt from 'jsonwebtoken';

export const GW = process.env.GATEWAY_URL ?? 'http://localhost:3000';
export const PENCARI_URL = process.env.PENCARI_URL ?? 'http://localhost:3001';
export const LOWONGAN_URL = process.env.LOWONGAN_URL ?? 'http://localhost:3002';
export const LAMARAN_URL = process.env.LAMARAN_URL ?? 'http://localhost:3003';

export interface Res { status: number; body: any; headers: Headers }

export async function http(method: string, url: string, opts: { token?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Res> {
  const res = await fetch(url, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {}),
      ...(opts.headers ?? {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let body: any = text;
  try { body = text ? JSON.parse(text) : undefined; } catch { /* non-JSON */ }
  return { status: res.status, body, headers: res.headers };
}

export const api = {
  get: (p: string, token?: string, headers?: Record<string, string>) => http('GET', GW + p, { token, headers }),
  post: (p: string, body?: unknown, token?: string, headers?: Record<string, string>) => http('POST', GW + p, { token, body, headers }),
  put: (p: string, body?: unknown, token?: string) => http('PUT', GW + p, { token, body }),
  patch: (p: string, body?: unknown, token?: string) => http('PATCH', GW + p, { token, body }),
  del: (p: string, token?: string) => http('DELETE', GW + p, { token }),
  gql: (query: string, variables?: Record<string, unknown>, token?: string) => http('POST', GW + '/graphql', { token, body: { query, variables } }),
};

export const uniq = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

/** Menjalankan query SQL di container MySQL milik service tertentu dengan user service tersebut. */
export function mysql(container: string, user: string, password: string, sql: string): { ok: boolean; out: string } {
  try {
    const out = execFileSync('docker', ['exec', '-e', `MYSQL_PWD=${password}`, container, 'mysql', `-u${user}`, '-N', '-B', '-e', sql], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, out: out.trim() };
  } catch (e: any) {
    return { ok: false, out: String(e.stderr ?? e.message).trim() };
  }
}

export function forgeToken(payload: object, secret: string) {
  return jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: 300 });
}

/**
 * Status akses langsung ke microservice (melewati Gateway).
 * 'unreachable' = port service tidak dipublikasikan (mode Docker Compose), yang juga merupakan
 * bukti bahwa client tidak bisa melewati Gateway.
 */
export async function directStatus(url: string, headers?: Record<string, string>): Promise<number | 'unreachable'> {
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(2000) });
    return r.status;
  } catch {
    return 'unreachable';
  }
}
