import { ButtonLink } from '../../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="font-display text-7xl font-extrabold text-sand-300">404</p>
      <h1 className="mt-4 text-2xl font-bold">Halaman tidak ditemukan</h1>
      <p className="mt-2 max-w-md text-muted">Alamat yang Anda buka tidak tersedia. Periksa kembali tautannya atau kembali ke beranda.</p>
      <div className="mt-8 flex gap-3">
        <ButtonLink to="/">Ke beranda</ButtonLink>
        <ButtonLink to="/lowongan" variant="outline">Cari lowongan</ButtonLink>
      </div>
    </div>
  );
}
