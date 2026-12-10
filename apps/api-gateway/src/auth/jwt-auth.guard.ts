import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@lowonganku/common';
import { AuthUser } from './auth.types';
import { IS_PUBLIC_KEY, getRequest } from './decorators';

/**
 * Guard global: memvalidasi JWT Bearer pada setiap request kecuali yang ditandai @Public().
 * Pada endpoint publik, token tetap dibaca jika ada (opsional) agar data bisa dipersonalisasi.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly jwt: JwtService) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [ctx.getHandler(), ctx.getClass()]);
    const req = getRequest(ctx);
    const header: string | undefined = req.headers?.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : undefined;

    if (!token) {
      if (isPublic) return true;
      throw new UnauthorizedException('Token tidak ada. Silakan login.');
    }
    try {
      const payload = await this.jwt.verifyAsync<AuthUser>(token, { algorithms: ['HS256'] });
      if (!Object.values(Role).includes(payload.role)) throw new Error('role');
      req.user = { sub: payload.sub, email: payload.email, role: payload.role, name: payload.name, companyId: payload.companyId };
      return true;
    } catch {
      if (isPublic) return true;
      throw new UnauthorizedException('Token tidak valid atau kedaluwarsa');
    }
  }
}
