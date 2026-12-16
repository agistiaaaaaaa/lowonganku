import administrasi from '../../assets/bidang/administrasi.webp';
import keuangan from '../../assets/bidang/keuangan-akuntansi.webp';
import operasional from '../../assets/bidang/operasional.webp';
import pariwisata from '../../assets/bidang/pariwisata-perhotelan.webp';
import pendidikan from '../../assets/bidang/pendidikan.webp';
import penjualan from '../../assets/bidang/penjualan-pemasaran.webp';
import teknologi from '../../assets/bidang/teknologi-informasi.webp';
import { categoryIcon } from './category-icon';

/** Potret pekerja per bidang (ilustrasi buatan AI, segaya dengan hero). Ukuran kepala dan matahari sudah disamakan. */
const PORTRAIT: Record<string, string> = {
  administrasi, 'keuangan-akuntansi': keuangan, operasional, 'pariwisata-perhotelan': pariwisata,
  pendidikan, 'penjualan-pemasaran': penjualan, 'teknologi-informasi': teknologi,
};

/** Bidang baru yang belum punya potret memakai matahari yang sama dengan ikon bidangnya. */
export function CategoryArt({ slug, small }: { slug: string; small?: boolean }) {
  const Icon = categoryIcon(slug);
  if (small) {
    return PORTRAIT[slug]
      ? <img src={PORTRAIT[slug]} width={720} height={916} alt="" loading="lazy" decoding="async" className="absolute -top-0.5 left-1/2 w-[4.5rem] max-w-none -translate-x-1/2" />
      : <span className="flex size-full items-center justify-center text-sand-300"><Icon className="size-6" strokeWidth={1.5} aria-hidden /></span>;
  }
  return PORTRAIT[slug]
    ? <img src={PORTRAIT[slug]} width={720} height={916} alt="" loading="lazy" decoding="async" className="arcade-portrait" />
    : <span className="arcade-sun"><Icon className="size-14" strokeWidth={1.25} aria-hidden /></span>;
}
