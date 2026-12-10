import { useRef, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { homeFor, useAuth } from '../../features/auth/AuthContext';
import { PageLoader } from '../../components/ui/Loading';
import type { Role } from '../../types/api';

/** Halaman yang wajib login dengan role tertentu. Role diambil dari sesi yang diverifikasi server. */
export function ProtectedRoute({ role, children }: { role: Role; children: ReactNode }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <PageLoader label="Memeriksa sesi…" />;
  if (status === 'anonymous' || !user) {
    return <Navigate to={`/masuk?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }
  if (user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}

/**
 * Halaman tamu (masuk/daftar): pengguna yang SUDAH login saat membuka halaman diarahkan ke dashboard-nya.
 * Jika login/registrasi baru saja berhasil di halaman ini, navigasi diserahkan ke halaman tersebut
 * (agar `?next=` dan tujuan khusus seperti /pencari/profil tidak didahului redirect default).
 */
export function GuestRoute({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const entry = useRef<'authenticated' | 'anonymous' | null>(null);
  if (entry.current === null && status !== 'loading') entry.current = status;
  if (status === 'loading') return <PageLoader label="Memeriksa sesi…" />;
  if (entry.current === 'authenticated' && status === 'authenticated' && user) return <Navigate to={homeFor(user.role)} replace />;
  return <>{children}</>;
}
