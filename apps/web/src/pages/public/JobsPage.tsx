import { JobBrowser } from '../../features/jobs/JobBrowser';

export function JobsPage() {
  return (
    <>
      <section className="bg-pine-950">
        <div className="container-page pb-16 pt-8 sm:pb-20 sm:pt-12">
          <h1 className="text-3xl font-bold text-white sm:text-4xl">Temukan pekerjaan yang tepat</h1>
          <p className="mt-3 max-w-2xl text-pine-200">Telusuri lowongan terbaru dari perusahaan lokal. Saring berdasarkan kategori, lokasi, dan tipe pekerjaan.</p>
        </div>
      </section>
      <div className="container-page relative -mt-9 pb-16">
        <JobBrowser detailBase="/lowongan" />
      </div>
    </>
  );
}
