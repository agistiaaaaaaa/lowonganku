import { describe, expect, it } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { ApiError, toApiError } from './api-client';

function axiosErr(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() } as never;
  return new AxiosError('x', 'ERR', config, null, { status, data, statusText: '', headers: {}, config } as never);
}

describe('toApiError', () => {
  it('memakai pesan string dari Gateway', () => {
    const e = toApiError(axiosErr(401, { statusCode: 401, message: 'Token tidak valid atau kedaluwarsa' }));
    expect(e).toBeInstanceOf(ApiError);
    expect(e.status).toBe(401);
    expect(e.message).toBe('Token tidak valid atau kedaluwarsa');
  });
  it('pesan validasi berupa array -> details', () => {
    const e = toApiError(axiosErr(400, { statusCode: 400, message: ['email must be an email', 'password too short'] }));
    expect(e.message).toBe('email must be an email');
    expect(e.details).toHaveLength(2);
  });
  it('503 komposisi membawa failedServices', () => {
    const e = toApiError(axiosErr(503, { statusCode: 503, message: 'gagal', failedServices: [{ service: 'service-pencari', status: 503, message: 'down' }] }));
    expect(e.body?.failedServices?.[0].service).toBe('service-pencari');
  });
  it('tanpa respons (server mati) -> pesan koneksi', () => {
    const config = { headers: new AxiosHeaders() } as never;
    const e = toApiError(new AxiosError('Network Error', 'ERR_NETWORK', config));
    expect(e.status).toBe(0);
    expect(e.message).toMatch(/Tidak dapat terhubung/);
  });
});
