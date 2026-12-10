import { JobBrowser } from '../../features/jobs/JobBrowser';

export function JobsPage() {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mb-8 max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-pine-500">Lowongan</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Temukan pekerjaan yang tepat</h1>
        <p className="mt-3 text-muted">Telusuri lowongan terbaru dari perusahaan lokal. Saring berdasarkan kategori, lokasi, dan tipe pekerjaan.</p>
      </div>
      <JobBrowser detailBase="/lowongan" />
    </div>
  );
}
