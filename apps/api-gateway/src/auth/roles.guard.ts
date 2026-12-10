import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@lowonganku/common';
import { ROLES_KEY, getRequest } from './decorators';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (!roles || roles.length === 0) return true;
    const user = getRequest(ctx).user;
    if (!user || !roles.includes(user.role)) {
      throw new ForbiddenException(`Akses ditolak. Endpoint ini khusus role: ${roles.join(', ')}`);
    }
    return true;
  }
}
