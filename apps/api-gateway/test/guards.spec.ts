import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@lowonganku/common';
import { RolesGuard } from '../src/auth/roles.guard';
import { JwtAuthGuard } from '../src/auth/jwt-auth.guard';

function ctx(req: any) {
  return { getType: () => 'http', getHandler: () => null, getClass: () => null, switchToHttp: () => ({ getRequest: () => req }) } as any;
}
const reflectorWith = (value: unknown) => ({ getAllAndOverride: () => value }) as unknown as Reflector;
const jwt = new JwtService({ secret: 'x'.repeat(40), signOptions: { issuer: 'lowonganku-gateway' }, verifyOptions: { issuer: 'lowonganku-gateway' } });

describe('RolesGuard', () => {
  it('meloloskan role yang sesuai', () => {
    expect(new RolesGuard(reflectorWith([Role.PENCARI])).canActivate(ctx({ user: { role: Role.PENCARI } }))).toBe(true);
  });
  it('menolak role lain (403)', () => {
    expect(() => new RolesGuard(reflectorWith([Role.PERUSAHAAN])).canActivate(ctx({ user: { role: Role.PENCARI } }))).toThrow(ForbiddenException);
  });
  it('endpoint tanpa @Roles meloloskan', () => {
    expect(new RolesGuard(reflectorWith(undefined)).canActivate(ctx({}))).toBe(true);
  });
});

describe('JwtAuthGuard', () => {
  it('token valid -> req.user terisi', async () => {
    const token = jwt.sign({ sub: 'u1', email: 'a@b.c', role: Role.PERUSAHAAN, companyId: 'c1' });
    const req: any = { headers: { authorization: `Bearer ${token}` } };
    await expect(new JwtAuthGuard(reflectorWith(false), jwt).canActivate(ctx(req))).resolves.toBe(true);
    expect(req.user).toEqual(expect.objectContaining({ sub: 'u1', role: Role.PERUSAHAAN, companyId: 'c1' }));
  });
  it('tanpa token pada endpoint terlindungi -> 401', async () => {
    await expect(new JwtAuthGuard(reflectorWith(false), jwt).canActivate(ctx({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('role di luar PENCARI/PERUSAHAAN -> 401', async () => {
    const token = jwt.sign({ sub: 'u1', email: 'a@b.c', role: 'ADMIN' });
    await expect(new JwtAuthGuard(reflectorWith(false), jwt).canActivate(ctx({ headers: { authorization: `Bearer ${token}` } }))).rejects.toBeInstanceOf(UnauthorizedException);
  });
  it('endpoint publik tanpa token -> lolos', async () => {
    await expect(new JwtAuthGuard(reflectorWith(true), jwt).canActivate(ctx({ headers: {} }))).resolves.toBe(true);
  });
});
