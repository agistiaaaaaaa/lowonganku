import { Link, useParams } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { JobDetail } from '../../features/jobs/JobDetail';

export function JobDetailPage() {
  const { id } = useParams();
  return (
    <div className="container-page py-8 sm:py-12">
      <Link to="/lowongan" className="-my-2 mb-4 inline-flex items-center gap-1.5 py-2 text-sm font-medium text-muted hover:text-pine-900">
        <ArrowLeft className="size-4" aria-hidden />Kembali ke daftar lowongan
      </Link>
      <JobDetail id={id!} backTo="/lowongan" backLabel="Lihat lowongan lain" />
    </div>
  );
}
