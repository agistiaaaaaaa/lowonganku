import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InternalRole } from './enums';
import { INTERNAL_TOKEN_HEADER, InternalIdentity, verifyInternalToken } from './internal-token';

export const ALLOW_ROLES_KEY = 'internal:allowRoles';
export const SKIP_INTERNAL_AUTH_KEY = 'internal:skip';

/** Batasi endpoint internal ke role tertentu (termasuk SERVICE). */
export const AllowRoles = (...roles: InternalRole[]) => SetMetadata(ALLOW_ROLES_KEY, roles);
/** Hanya untuk endpoint health check. */
export const SkipInternalAuth = () => SetMetadata(SKIP_INTERNAL_AUTH_KEY, true);

export const Identity = createParamDecorator((_: unknown, ctx: ExecutionContext): InternalIdentity => {
  return ctx.switchToHttp().getRequest().identity;
});

/**
 * Dipasang global di setiap microservice. Setiap request wajib membawa token internal
 * yang valid untuk audience service ini. Header identitas polos (x-user-id, dsb.) tidak pernah dibaca.
 */
@Injectable()
export class InternalAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly serviceName: string,
    private readonly secret: string,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(SKIP_INTERNAL_AUTH_KEY, targets)) return true;

    const req = context.switchToHttp().getRequest();
    const token = req.headers[INTERNAL_TOKEN_HEADER];
    if (!token || typeof token !== 'string') {
      throw new UnauthorizedException('Token internal tidak ada');
    }
    let identity: InternalIdentity;
    try {
      identity = verifyInternalToken(token, this.serviceName, this.secret);
    } catch {
      throw new UnauthorizedException('Token internal tidak valid');
    }
    req.identity = identity;

    const allowed = this.reflector.getAllAndOverride<InternalRole[]>(ALLOW_ROLES_KEY, targets);
    if (allowed && !allowed.includes(identity.role)) {
      throw new ForbiddenException(`Role ${identity.role} tidak diizinkan`);
    }
    return true;
  }
}
