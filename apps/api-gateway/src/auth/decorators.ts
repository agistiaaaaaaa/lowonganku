import { ExecutionContext, SetMetadata, createParamDecorator } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { Role } from '@lowonganku/common';
import { AuthUser } from './auth.types';

export const IS_PUBLIC_KEY = 'auth:isPublic';
export const ROLES_KEY = 'auth:roles';

/** Endpoint tanpa login. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
/** Endpoint hanya untuk role tertentu (PENCARI / PERUSAHAAN). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export function getRequest(ctx: ExecutionContext) {
  if (ctx.getType<string>() === 'graphql') return GqlExecutionContext.create(ctx).getContext().req;
  return ctx.switchToHttp().getRequest();
}

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser | undefined => getRequest(ctx).user);
