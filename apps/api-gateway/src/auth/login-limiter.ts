import { HttpException, HttpStatus, Injectable } from '@nestjs/common';

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60_000;
const MAX_KEYS = 10_000;

/**
 * Pembatas tebak-password: setelah 10 login gagal untuk akun + IP yang sama, login ditahan sampai
 * 15 menit sejak kegagalan pertama. Login yang berhasil menghapus hitungan.
 * Disimpan di memori proses; jika Gateway dijalankan lebih dari satu instance, pindahkan ke Redis.
 */
@Injectable()
export class LoginLimiter {
  private readonly failures = new Map<string, { count: number; resetAt: number }>();

  async run<T>(key: string, attempt: () => Promise<T>, now = Date.now()): Promise<T> {
    const entry = this.failures.get(key);
    if (entry && entry.resetAt <= now) this.failures.delete(key);
    else if (entry && entry.count >= MAX_FAILURES) {
      const minutes = Math.ceil((entry.resetAt - now) / 60_000);
      throw new HttpException(
        { statusCode: 429, message: `Terlalu banyak percobaan login. Coba lagi dalam ${minutes} menit.` },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    try {
      const result = await attempt();
      this.failures.delete(key);
      return result;
    } catch (err) {
      if (err instanceof HttpException && err.getStatus() === 401) this.record(key, now);
      throw err;
    }
  }

  private record(key: string, now: number) {
    const entry = this.failures.get(key);
    if (entry) { entry.count++; return; }
    if (this.failures.size >= MAX_KEYS) {
      for (const [k, v] of this.failures) if (v.resetAt <= now) this.failures.delete(k);
      // Masih penuh: buang entri tertua agar memori tetap terbatas.
      if (this.failures.size >= MAX_KEYS) this.failures.delete(this.failures.keys().next().value!);
    }
    this.failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
  }
}
