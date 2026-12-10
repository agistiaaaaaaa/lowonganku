import axios, { AxiosError } from 'axios';
import type { ApiErrorBody } from '../types/api';
import { tokenStore } from '../utils/token-store';

/** Satu-satunya base URL: API Gateway. Service internal (3001-3003) tidak pernah dipanggil langsung. */
export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

/** Error terstandar untuk seluruh UI. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details: string[] = [],
    public readonly body?: ApiErrorBody,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const FALLBACK: Record<number, string> = {
  0: 'Tidak dapat terhubung ke server. Periksa koneksi Anda atau pastikan API Gateway berjalan.',
  400: 'Data yang dikirim tidak valid.',
  401: 'Sesi Anda berakhir. Silakan masuk kembali.',
  403: 'Anda tidak memiliki akses ke fitur ini.',
  404: 'Data tidak ditemukan.',
  409: 'Data sudah ada.',
  502: 'Layanan sedang bermasalah. Coba lagi beberapa saat.',
  503: 'Sebagian layanan sedang tidak tersedia. Coba lagi beberapa saat.',
  504: 'Layanan terlalu lama merespons. Coba lagi.',
};

export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError(err)) {
    const e = err as AxiosError<ApiErrorBody>;
    const status = e.response?.status ?? 0;
    const body = e.response?.data;
    const raw = body?.message;
    const details = Array.isArray(raw) ? raw : [];
    const message = typeof raw === 'string' && raw ? raw : details[0] ?? FALLBACK[status] ?? (e.code === 'ECONNABORTED' ? FALLBACK[504] : 'Terjadi kesalahan tak terduga.');
    return new ApiError(message, status, details, body);
  }
  return new ApiError(err instanceof Error ? err.message : 'Terjadi kesalahan tak terduga.', 0);
}

/** Dipanggil saat server menolak token (401) pada request yang membawa token. */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

api.interceptors.request.use((config) => {
  const token = tokenStore.token();
  if (token) config.headers.set('Authorization', `Bearer ${token}`);
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const sentToken = axios.isAxiosError(err) && Boolean(err.config?.headers?.Authorization);
    if (axios.isAxiosError(err) && err.response?.status === 401 && sentToken) onUnauthorized?.();
    return Promise.reject(toApiError(err));
  },
);

/** POST /graphql. Error GraphQL dinormalisasi menjadi ApiError. */
export async function graphql<T>(query: string, variables?: Record<string, unknown>): Promise<{ data: T; errors?: { message: string; path?: (string | number)[] }[] }> {
  const res = await api.post('/graphql', { query, variables });
  const body = res.data as { data: T | null; errors?: { message: string; path?: (string | number)[]; extensions?: { status?: number } }[] };
  if (!body.data && body.errors?.length) {
    const first = body.errors[0];
    const status = first.extensions?.status ?? 400;
    if (status === 401 && tokenStore.token()) onUnauthorized?.();
    throw new ApiError(first.message, status);
  }
  return { data: body.data as T, errors: body.errors };
}
