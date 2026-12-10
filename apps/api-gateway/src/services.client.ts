import { Injectable } from '@nestjs/common';
import { InternalIdentity, InternalRequestOptions, SERVICE_ROLE, callService, signInternalToken } from '@lowonganku/common';
import { AuthUser } from './auth/auth.types';

export type ServiceName = 'service-pencari' | 'service-lowongan' | 'service-lamaran';

/**
 * Satu-satunya jalur Gateway ke microservice.
 * Gateway TIDAK meneruskan header dari client; ia membangun request baru dan menandatangani
 * identitas (dari JWT yang sudah tervalidasi) ke dalam token internal berumur pendek.
 */
@Injectable()
export class ServicesClient {
  private readonly urls: Record<ServiceName, string> = {
    'service-pencari': process.env.PENCARI_URL ?? 'http://localhost:3001',
    'service-lowongan': process.env.LOWONGAN_URL ?? 'http://localhost:3002',
    'service-lamaran': process.env.LAMARAN_URL ?? 'http://localhost:3003',
  };
  private readonly secret = process.env.INTERNAL_JWT_SECRET!;
  private readonly timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 5000);

  constructor() {
    if (!this.secret) throw new Error('INTERNAL_JWT_SECRET wajib diisi');
  }

  call<T = any>(
    service: ServiceName,
    path: string,
    user: AuthUser | undefined | 'SERVICE',
    opts: Omit<InternalRequestOptions, 'token' | 'serviceName'> = {},
  ): Promise<T> {
    const identity: InternalIdentity =
      user === 'SERVICE' || !user
        ? { sub: 'api-gateway', role: SERVICE_ROLE, caller: 'api-gateway' }
        : { sub: user.sub, role: user.role, email: user.email, companyId: user.companyId, caller: 'api-gateway' };
    const token = signInternalToken(identity, service, this.secret);
    return callService<T>(this.urls[service], path, { timeoutMs: this.timeoutMs, ...opts, token, serviceName: service });
  }

  baseUrl(service: ServiceName) {
    return this.urls[service];
  }
}
