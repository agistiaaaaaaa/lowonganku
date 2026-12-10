import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../components/ui/Toast';
import { AuthProvider } from '../features/auth/AuthContext';

/** Render dengan provider lengkap (router memori, query client, toast, auth). */
export function renderWithProviders(ui: ReactElement, { route = '/', path = '*' }: { route?: string; path?: string } = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path={path} element={ui} />
              <Route path="/masuk" element={<p>HALAMAN MASUK</p>} />
              <Route path="/pencari" element={<p>DASHBOARD PENCARI</p>} />
              <Route path="/pencari/lamaran" element={<p>LAMARAN SAYA</p>} />
              <Route path="/perusahaan" element={<p>DASHBOARD PERUSAHAAN</p>} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** JWT palsu (tanda tangan tidak divalidasi di client) untuk menguji alur sesi. */
export function fakeJwt(claims: Record<string, unknown>) {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(claims)}.signature`;
}
