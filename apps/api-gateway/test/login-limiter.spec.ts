import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { LoginLimiter } from '../src/auth/login-limiter';

const gagal = () => Promise.reject(new UnauthorizedException());
const status = (p: Promise<unknown>) => p.then(() => 200, (e) => e.getStatus());

describe('LoginLimiter', () => {
  it('menahan login setelah 10 kegagalan, lalu membuka lagi setelah 15 menit', async () => {
    const l = new LoginLimiter();
    for (let i = 0; i < 10; i++) expect(await status(l.run('a', gagal, 0))).toBe(401);
    expect(await status(l.run('a', async () => 'ok', 1000))).toBe(429);
    expect(await status(l.run('b', async () => 'ok', 1000))).toBe(200); // akun lain tidak terdampak
    expect(await status(l.run('a', async () => 'ok', 15 * 60_000))).toBe(200);
  });
  it('login berhasil menghapus hitungan; error selain 401 tidak dihitung', async () => {
    const l = new LoginLimiter();
    for (let i = 0; i < 9; i++) await status(l.run('a', gagal, 0));
    await l.run('a', async () => 'ok', 0);
    for (let i = 0; i < 20; i++) expect(await status(l.run('a', () => Promise.reject(new ServiceUnavailableException()), 0))).toBe(503);
    expect(await status(l.run('a', gagal, 0))).toBe(401);
  });
});
