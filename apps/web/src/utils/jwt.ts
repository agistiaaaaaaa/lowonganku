/**
 * Membaca klaim JWT TANPA memverifikasi tanda tangan, HANYA untuk UX (jadwal auto-logout).
 * Identitas & role yang dipakai aplikasi selalu berasal dari server (respons login / GET /auth/me),
 * dan setiap request tetap divalidasi Gateway.
 */
export interface JwtClaims {
  sub?: string;
  role?: string;
  exp?: number;
  iat?: number;
}

export function decodeJwt(token: string): JwtClaims | null {
  const part = token.split('.')[1];
  if (!part) return null;
  try {
    const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    return JSON.parse(atob(b64)) as JwtClaims;
  } catch {
    return null;
  }
}

/** Milidetik hingga token kedaluwarsa (negatif = sudah kedaluwarsa, null = tidak diketahui). */
export function msUntilExpiry(token: string, now = Date.now()): number | null {
  const exp = decodeJwt(token)?.exp;
  return typeof exp === 'number' ? exp * 1000 - now : null;
}

export function isExpired(token: string, now = Date.now(), skewMs = 5000): boolean {
  const ms = msUntilExpiry(token, now);
  return ms !== null && ms <= skewMs;
}
