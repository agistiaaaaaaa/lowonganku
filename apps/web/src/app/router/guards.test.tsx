import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import { ProtectedRoute, GuestRoute } from './guards';
import { renderWithProviders, fakeJwt } from '../../test/render';
import { tokenStore } from '../../utils/token-store';

const me = vi.fn();
vi.mock('../../services/auth-api', () => ({ authApi: { me: () => me() } }));

function storeSession(role: 'PENCARI' | 'PERUSAHAAN', expSec = Date.now() / 1000 + 3600) {
  tokenStore.clear();
  tokenStore.set({ token: fakeJwt({ sub: 'u1', role, exp: expSec }), user: { id: 'u1', email: 'a@b.c', role } });
}

describe('ProtectedRoute', () => {
  beforeEach(() => { me.mockReset(); tokenStore.clear(); });

  it('tamu diarahkan ke halaman masuk', async () => {
    renderWithProviders(<ProtectedRoute role="PENCARI"><p>RAHASIA</p></ProtectedRoute>, { route: '/pencari/profil', path: '/pencari/profil' });
    expect(await screen.findByText('HALAMAN MASUK')).toBeInTheDocument();
    expect(screen.queryByText('RAHASIA')).not.toBeInTheDocument();
  });

  it('role sesuai (diverifikasi server lewat /auth/me) dapat mengakses', async () => {
    storeSession('PENCARI');
    me.mockResolvedValue({ sub: 'u1', email: 'a@b.c', role: 'PENCARI' });
    renderWithProviders(<ProtectedRoute role="PENCARI"><p>RAHASIA</p></ProtectedRoute>, { route: '/pencari/profil', path: '/pencari/profil' });
    expect(await screen.findByText('RAHASIA')).toBeInTheDocument();
    expect(me).toHaveBeenCalledTimes(1);
  });

  it('role salah diarahkan ke dashboard role-nya sendiri', async () => {
    storeSession('PERUSAHAAN');
    me.mockResolvedValue({ sub: 'u1', email: 'a@b.c', role: 'PERUSAHAAN', companyId: 'c1' });
    renderWithProviders(<ProtectedRoute role="PENCARI"><p>RAHASIA</p></ProtectedRoute>, { route: '/pencari/profil', path: '/pencari/profil' });
    expect(await screen.findByText('DASHBOARD PERUSAHAAN')).toBeInTheDocument();
  });

  it('role tersimpan dimanipulasi: server yang menentukan', async () => {
    // sessionStorage diubah menjadi PERUSAHAAN, tetapi server menyatakan token milik PENCARI
    storeSession('PERUSAHAAN');
    me.mockResolvedValue({ sub: 'u1', email: 'a@b.c', role: 'PENCARI' });
    renderWithProviders(<ProtectedRoute role="PERUSAHAAN"><p>AREA PERUSAHAAN</p></ProtectedRoute>, { route: '/area-perusahaan', path: '/area-perusahaan' });
    expect(await screen.findByText('DASHBOARD PENCARI')).toBeInTheDocument();
  });

  it('token ditolak server (401) -> sesi dihapus, ke halaman masuk', async () => {
    storeSession('PENCARI');
    me.mockImplementation(async () => { throw Object.assign(new Error('x'), { status: 401 }); });
    renderWithProviders(<ProtectedRoute role="PENCARI"><p>RAHASIA</p></ProtectedRoute>, { route: '/pencari/profil', path: '/pencari/profil' });
    expect(await screen.findByText('HALAMAN MASUK')).toBeInTheDocument();
    expect(tokenStore.get()).toBeNull();
  });

  it('token kedaluwarsa tidak dipakai sama sekali', async () => {
    storeSession('PENCARI', Date.now() / 1000 - 10);
    renderWithProviders(<ProtectedRoute role="PENCARI"><p>RAHASIA</p></ProtectedRoute>, { route: '/pencari/profil', path: '/pencari/profil' });
    expect(await screen.findByText('HALAMAN MASUK')).toBeInTheDocument();
    expect(me).not.toHaveBeenCalled();
  });
});

describe('GuestRoute', () => {
  it('pengguna login diarahkan ke dashboard', async () => {
    storeSession('PENCARI');
    me.mockResolvedValue({ sub: 'u1', email: 'a@b.c', role: 'PENCARI' });
    renderWithProviders(<GuestRoute><p>FORM MASUK</p></GuestRoute>, { route: '/x', path: '/x' });
    expect(await screen.findByText('DASHBOARD PENCARI')).toBeInTheDocument();
  });
});
