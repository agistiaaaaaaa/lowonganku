import * as jwt from 'jsonwebtoken';
import { InternalRole } from './enums';

/** Header yang dipakai Gateway/service untuk membawa identitas internal yang sudah ditandatangani. */
export const INTERNAL_TOKEN_HEADER = 'x-internal-token';

export interface InternalIdentity {
  sub: string;
  role: InternalRole;
  email?: string;
  companyId?: string;
  /** Nama pemanggil (api-gateway / service-lamaran). */
  caller: string;
}

const ISSUER = 'lowonganku-internal';

/**
 * Token internal berumur pendek (default 60 detik) dengan audience = nama service tujuan.
 * Ditandatangani dengan INTERNAL_JWT_SECRET yang tidak pernah dikirim ke client.
 */
export function signInternalToken(
  identity: InternalIdentity,
  audience: string,
  secret: string,
  expiresInSeconds = 60,
): string {
  return jwt.sign({ ...identity }, secret, {
    algorithm: 'HS256',
    audience,
    issuer: ISSUER,
    expiresIn: expiresInSeconds,
  });
}

export function verifyInternalToken(token: string, audience: string, secret: string): InternalIdentity {
  const payload = jwt.verify(token, secret, {
    algorithms: ['HS256'],
    audience,
    issuer: ISSUER,
  }) as jwt.JwtPayload & InternalIdentity;
  return {
    sub: payload.sub as string,
    role: payload.role,
    email: payload.email,
    companyId: payload.companyId,
    caller: payload.caller,
  };
}
