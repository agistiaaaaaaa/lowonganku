import { describe, expect, it, vi, beforeEach } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginPage } from './LoginPage';
import { renderWithProviders, fakeJwt } from '../../test/render';
import { ApiError } from '../../services/api-client';
import { GuestRoute } from '../../app/router/guards';

const login = vi.fn();
// Untuk skenario gagal dipakai fungsi biasa: Vitest 4 melacak promise hasil vi.fn dan
// melaporkan rejection-nya sebagai error test walaupun aplikasi sudah menangkapnya.
let failWith: Error | null = null;
vi.mock('../../services/auth-api', () => ({
  authApi: {
    login: (...a: unknown[]) => (failWith ? Promise.reject(failWith) : login(...a)),
    me: vi.fn(),
  },
}));

const ok = (role: 'PENCARI' | 'PERUSAHAAN') => ({
  accessToken: fakeJwt({ sub: 'u1', role, exp: Date.now() / 1000 + 3600 }), tokenType: 'Bearer', expiresIn: '1h',
  user: { id: 'u1', email: 'budi@example.com', name: 'Budi', role, companyId: role === 'PERUSAHAAN' ? 'c1' : undefined },
});

describe('LoginPage', () => {
  beforeEach(() => { login.mockReset(); failWith = null; });

  it('validasi form sebelum memanggil API', async () => {
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.click(screen.getByRole('button', { name: /masuk sebagai pencari/i }));
    expect(await screen.findByText('Email wajib diisi')).toBeInTheDocument();
    expect(screen.getByText('Password wajib diisi')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('login pencari memanggil endpoint pencari lalu ke dashboard pencari', async () => {
    login.mockResolvedValue(ok('PENCARI'));
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText(/email/i), 'budi@example.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Rahasia123!');
    await userEvent.click(screen.getByRole('button', { name: /masuk sebagai pencari/i }));
    expect(await screen.findByText('DASHBOARD PENCARI')).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith('pencari', { email: 'budi@example.com', password: 'Rahasia123!' });
    expect(sessionStorage.getItem('lowonganku.session')).not.toContain('Rahasia123!');
  });

  it('tab perusahaan memakai endpoint perusahaan; role dari respons server', async () => {
    login.mockResolvedValue(ok('PERUSAHAAN'));
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.click(screen.getByRole('tab', { name: 'Perusahaan' }));
    await userEvent.type(screen.getByLabelText(/email/i), 'hr@pt.co.id');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Rahasia123!');
    await userEvent.click(screen.getByRole('button', { name: /masuk sebagai perusahaan/i }));
    expect(await screen.findByText('DASHBOARD PERUSAHAAN')).toBeInTheDocument();
    expect(login.mock.calls[0][0]).toBe('perusahaan');
  });

  it('kredensial salah menampilkan pesan error dari server', async () => {
    failWith = new ApiError('Email atau password salah', 401);
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText(/email/i), 'budi@example.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'salah');
    await userEvent.click(screen.getByRole('button', { name: /masuk sebagai pencari/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/email atau password salah/i);
    expect(sessionStorage.getItem('lowonganku.session')).toBeNull();
  });

  it('regresi: setelah login di halaman tamu, ?next= dihormati (tidak didahului redirect GuestRoute)', async () => {
    login.mockResolvedValue(ok('PENCARI'));
    renderWithProviders(<GuestRoute><LoginPage /></GuestRoute>, { route: '/login?next=%2Fpencari%2Flamaran', path: '/login' });
    await userEvent.type(await screen.findByLabelText(/email/i), 'budi@example.com');
    await userEvent.type(screen.getByLabelText(/^password/i), 'Rahasia123!');
    await userEvent.click(screen.getByRole('button', { name: /masuk sebagai pencari/i }));
    expect(await screen.findByText('LAMARAN SAYA')).toBeInTheDocument();
  });
});
