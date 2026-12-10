import { useParams } from 'react-router';
import { JobBrowser } from '../../features/jobs/JobBrowser';
import { JobDetail } from '../../features/jobs/JobDetail';
import { PageHeader } from '../../components/common/PageHeader';

export function SeekerJobsPage() {
  return (
    <>
      <PageHeader title="Cari lowongan" description="Telusuri lowongan terbaru dan kirim lamaran langsung dari dashboard." />
      <JobBrowser detailBase="/pencari/lowongan" />
    </>
  );
}

export function SeekerJobDetailPage() {
  const { id } = useParams();
  return (
    <>
      <PageHeader title="Detail lowongan" back={{ to: '/pencari/lowongan', label: 'Kembali ke pencarian' }} />
      <JobDetail id={id!} backTo="/pencari/lowongan" backLabel="Cari lowongan lain" />
    </>
  );
}
