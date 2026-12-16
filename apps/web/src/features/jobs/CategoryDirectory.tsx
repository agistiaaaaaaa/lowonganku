import { Link } from 'react-router';
import { ArrowRight, LayoutGrid, type LucideIcon } from 'lucide-react';
import { Skeleton } from '../../components/ui/Loading';
import { EmptyState, ErrorState } from '../../components/ui/States';
import { categoryIcon } from './category-icon';
import { useCategories, useJobs } from './queries';

/** Batas maksimum `limit` di API. Jumlah per kategori hanya ditampilkan bila satu halaman ini memuat semua lowongan. */
const COUNT_LIMIT = 100;

function Row({ to, icon: Icon, name, count }: { to: string; icon: LucideIcon; name: string; count?: number }) {
  return (
    <li className="border-t border-line">
      <Link to={to} className="group -mx-3 flex min-h-20 items-center gap-4 rounded-2xl px-3 py-3 transition-colors duration-200 hover:bg-pine-950 sm:-mx-4 sm:px-4">
        <Icon className="size-6 shrink-0 text-sand-500 transition-colors group-hover:text-sand-300" strokeWidth={1.5} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-display text-lg font-semibold leading-tight text-ink transition-colors group-hover:text-white">{name}</span>
          {count !== undefined && <span className="mt-1 block text-sm text-muted transition-colors group-hover:text-pine-200">{count ? `${count} lowongan` : 'Belum ada lowongan'}</span>}
        </span>
        <ArrowRight className="size-5 shrink-0 text-pine-300 transition group-hover:translate-x-1 group-hover:text-sand-300" strokeWidth={1.75} aria-hidden />
      </Link>
    </li>
  );
}

/** Direktori kategori di beranda, lengkap dengan jumlah lowongan aktif. */
export function CategoryDirectory() {
  const categories = useCategories();
  const all = useJobs({ page: 1, limit: COUNT_LIMIT }).data;
  const exact = all && all.meta.total <= COUNT_LIMIT;

  if (categories.isLoading) return <div className="grid gap-x-12 sm:grid-cols-2">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="my-3 h-14 rounded-2xl" />)}</div>;
  if (categories.error) return <ErrorState error={categories.error} onRetry={() => categories.refetch()} />;
  if (!categories.data?.length) return <EmptyState title="Belum ada kategori" />;

  return (
    <ul className="grid gap-x-12 sm:grid-cols-2">
      {categories.data.map((c) => (
        <Row key={c.id} to={`/lowongan?kategori=${c.slug}`} icon={categoryIcon(c.slug)} name={c.name}
          count={exact ? all.data.filter((j) => j.category?.slug === c.slug).length : undefined} />
      ))}
      <Row to="/lowongan" icon={LayoutGrid} name="Semua bidang" count={all?.meta.total} />
    </ul>
  );
}
