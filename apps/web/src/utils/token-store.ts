import type { AuthUser } from '../types/api';

/**
 * Penyimpanan sesi.
 * Backend mengembalikan JWT di body JSON (tidak mendukung cookie HttpOnly), sehingga token harus
 * disimpan di sisi client. Dipilih sessionStorage (bukan localStorage): token hilang saat tab/jendela
 * ditutup, tidak dibagikan antar-tab, dan selalu dihapus saat logout / 401 / kedaluwarsa.
 * Password TIDAK PERNAH disimpan.
 */
const KEY = 'lowonganku.session';

export interface StoredSession {
  token: string;
  user: AuthUser;
}

let memory: StoredSession | null = null;

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export const tokenStore = {
  get(): StoredSession | null {
    if (memory) return memory;
    const raw = storage()?.getItem(KEY);
    if (!raw) return null;
    try {
      memory = JSON.parse(raw) as StoredSession;
      return memory;
    } catch {
      storage()?.removeItem(KEY);
      return null;
    }
  },
  set(session: StoredSession) {
    memory = session;
    storage()?.setItem(KEY, JSON.stringify(session));
  },
  clear() {
    memory = null;
    storage()?.removeItem(KEY);
  },
  token(): string | null {
    return this.get()?.token ?? null;
  },
};
