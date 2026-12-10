import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@lowonganku/common';
import { ServicesClient } from '../services.client';
import { AuthUser } from './auth.types';

interface VerifiedAccount {
  id: string;
  email: string;
  fullName?: string;
  role: Role;
  companyId?: string;
  companyName?: string;
}

/** Gateway adalah satu-satunya penerbit JWT publik. Service hanya memverifikasi kredensial. */
@Injectable()
export class AuthService {
  constructor(private readonly services: ServicesClient, private readonly jwt: JwtService) {}

  private issue(acc: VerifiedAccount) {
    const payload: AuthUser = { sub: acc.id, email: acc.email, role: acc.role, name: acc.fullName, companyId: acc.companyId };
    return {
      accessToken: this.jwt.sign(payload),
      tokenType: 'Bearer',
      expiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
      user: { id: acc.id, email: acc.email, name: acc.fullName, role: acc.role, companyId: acc.companyId, companyName: acc.companyName },
    };
  }

  async registerPencari(dto: object) {
    return this.issue(await this.services.call<VerifiedAccount>('service-pencari', '/auth/register', 'SERVICE', { method: 'POST', body: dto }));
  }
  async loginPencari(dto: object) {
    return this.issue(await this.services.call<VerifiedAccount>('service-pencari', '/auth/verify', 'SERVICE', { method: 'POST', body: dto }));
  }
  async registerPerusahaan(dto: object) {
    return this.issue(await this.services.call<VerifiedAccount>('service-lowongan', '/auth/register', 'SERVICE', { method: 'POST', body: dto }));
  }
  async loginPerusahaan(dto: object) {
    return this.issue(await this.services.call<VerifiedAccount>('service-lowongan', '/auth/verify', 'SERVICE', { method: 'POST', body: dto }));
  }
}
