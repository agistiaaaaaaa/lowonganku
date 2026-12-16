import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { authApi, type AccountType, type LoginInput, type RegisterCompanyInput, type RegisterSeekerInput } from '../../services/auth-api';
import { setUnauthorizedHandler } from '../../services/api-client';
import type { AuthResponse, AuthUser, Role } from '../../types/api';
import { tokenStore } from '../../utils/token-store';
import { isExpired, msUntilExpiry } from '../../utils/jwt';
import { useToast } from '../../components/ui/Toast';

type Status = 'loading' | 'authenticated' | 'anonymous';

interface AuthContextValue {
  status: Status;
  user: AuthUser | null;
  login: (type: AccountType, input: LoginInput) => Promise<AuthUser>;
  registerSeeker: (input: RegisterSeekerInput) => Promise<AuthUser>;
  registerCompany: (input: RegisterCompanyInput) => Promise<AuthUser>;
  logout: (reason?: 'manual' | 'expired' | 'unauthorized') => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function homeFor(role: Role) {
  return role === 'PENCARI' ? '/pencari' : '/perusahaan';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [status, setStatus] = useState<Status>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const expiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => { if (expiryTimer.current) clearTimeout(expiryTimer.current); expiryTimer.current = null; };

  const logout = useCallback((reason: 'manual' | 'expired' | 'unauthorized' = 'manual') => {
    clearTimer();
    const had = Boolean(tokenStore.get());
    tokenStore.clear();
    setUser(null);
    setStatus('anonymous');
    queryClient.clear();
    if (reason === 'manual') {
      toast.success('Anda telah keluar');
      navigate('/');
    } else if (had) {
      toast.info(reason === 'expired' ? 'Sesi Anda telah berakhir' : 'Sesi tidak valid', 'Silakan masuk kembali untuk melanjutkan.');
      // Halaman publik tetap bisa dibaca tanpa login; hanya halaman akun yang diarahkan ke /masuk.
      if (!/^\/(pencari|perusahaan)(\/|$)/.test(window.location.pathname)) return;
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      navigate(`/masuk?next=${next}`, { replace: true });
    }
  }, [navigate, queryClient, toast]);

  // Ref agar fungsi di bawah stabil: identitas navigate berubah tiap pindah halaman,
  // dan kita tidak ingin verifikasi sesi / timer dijadwalkan ulang karenanya.
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  const scheduleExpiry = useCallback((token: string) => {
    clearTimer();
    const ms = msUntilExpiry(token);
    // setTimeout maksimal ~24,8 hari; token Gateway default 1 jam.
    if (ms !== null) expiryTimer.current = setTimeout(() => logoutRef.current('expired'), Math.max(0, Math.min(ms, 2 ** 31 - 1)));
  }, []);

  const accept = useCallback((res: AuthResponse): AuthUser => {
    tokenStore.set({ token: res.accessToken, user: res.user });
    queryClient.clear();
    setUser(res.user);
    setStatus('authenticated');
    scheduleExpiry(res.accessToken);
    return res.user;
  }, [queryClient, scheduleExpiry]);

  // Pulihkan sesi dari sessionStorage, lalu VERIFIKASI ke server (GET /auth/me).
  useEffect(() => {
    const stored = tokenStore.get();
    if (!stored || isExpired(stored.token)) {
      tokenStore.clear();
      setStatus('anonymous');
      return;
    }
    let cancelled = false;
    authApi.me()
      .then((me) => {
        if (cancelled) return;
        // Identitas & role dari server, bukan dari data tersimpan.
        const verified: AuthUser = { ...stored.user, id: me.sub, email: me.email, role: me.role, name: me.name, companyId: me.companyId };
        tokenStore.set({ token: stored.token, user: verified });
        setUser(verified);
        setStatus('authenticated');
        scheduleExpiry(stored.token);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 401 || err?.status === 403) {
          tokenStore.clear();
          setStatus('anonymous');
        } else {
          // Gateway tidak terjangkau: sesi dipertahankan, request berikutnya tetap divalidasi server.
          setUser(stored.user);
          setStatus('authenticated');
          scheduleExpiry(stored.token);
        }
      });
    return () => { cancelled = true; };
  }, [scheduleExpiry]);

  useEffect(() => {
    setUnauthorizedHandler(() => logoutRef.current('unauthorized'));
    return () => { setUnauthorizedHandler(null); clearTimer(); };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    status,
    user,
    logout,
    login: async (type, input) => accept(await authApi.login(type, input)),
    registerSeeker: async (input) => accept(await authApi.registerSeeker(input)),
    registerCompany: async (input) => accept(await authApi.registerCompany(input)),
  }), [status, user, logout, accept]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
