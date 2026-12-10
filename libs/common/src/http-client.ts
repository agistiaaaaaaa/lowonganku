import { HttpException, HttpStatus, ServiceUnavailableException, GatewayTimeoutException } from '@nestjs/common';
import { INTERNAL_TOKEN_HEADER } from './internal-token';

export interface InternalRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  token: string;
  timeoutMs?: number;
  /** Nama service tujuan, untuk pesan error. */
  serviceName: string;
}

/**
 * Pemanggil HTTP internal dengan timeout (AbortController).
 * - Service tidak bisa dihubungi  -> 503
 * - Timeout                       -> 504
 * - Error 4xx/5xx dari upstream   -> diteruskan dengan status yang sama
 */
export async function callService<T>(baseUrl: string, path: string, opts: InternalRequestOptions): Promise<T> {
  const url = new URL(path, baseUrl);
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 3000);
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method ?? 'GET',
      headers: {
        'content-type': 'application/json',
        [INTERNAL_TOKEN_HEADER]: opts.token,
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new GatewayTimeoutException({
        statusCode: 504,
        message: `${opts.serviceName} tidak merespons dalam ${opts.timeoutMs ?? 3000} ms`,
        service: opts.serviceName,
      });
    }
    throw new ServiceUnavailableException({
      statusCode: 503,
      message: `${opts.serviceName} tidak tersedia`,
      service: opts.serviceName,
    });
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: unknown = undefined;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new HttpException(
        { statusCode: 502, message: `Respons ${opts.serviceName} bukan JSON valid`, service: opts.serviceName },
        HttpStatus.BAD_GATEWAY,
      );
    }
  }
  if (!res.ok) {
    const body = (data && typeof data === 'object' ? data : { message: text }) as Record<string, unknown>;
    throw new HttpException({ ...body, statusCode: res.status, service: opts.serviceName }, res.status);
  }
  return data as T;
}
