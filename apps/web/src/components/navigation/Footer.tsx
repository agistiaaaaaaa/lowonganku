import { Link } from 'react-router';
import { Logo } from '../common/Logo';

export function Footer() {
  return (
    <footer className="mt-24 bg-pine-950 text-pine-100">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo inverse />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-pine-200/80">
            Bursa kerja lokal yang mempertemukan pencari kerja dengan perusahaan di sekitar Anda, cepat, transparan, dan tanpa biaya.
          </p>
        </div>
        <div>
          <h2 className="font-display text-sm font-semibold text-white">Pencari kerja</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="text-pine-200/80 hover:text-white" to="/lowongan">Cari lowongan</Link></li>
            <li><Link className="text-pine-200/80 hover:text-white" to="/daftar">Buat akun</Link></li>
            <li><Link className="text-pine-200/80 hover:text-white" to="/masuk">Masuk</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="font-display text-sm font-semibold text-white">Perusahaan</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link className="text-pine-200/80 hover:text-white" to="/daftar?tipe=perusahaan">Daftarkan perusahaan</Link></li>
            <li><Link className="text-pine-200/80 hover:text-white" to="/masuk?tipe=perusahaan">Masuk perusahaan</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="container-page py-6 text-xs text-pine-200/60">© {new Date().getFullYear()} LowonganKu: Tugas Praktikum Web Service Microservices, STMIK Lombok.</p>
      </div>
    </footer>
  );
}
