import { Building2, ClipboardList, Code2, GraduationCap, Hotel, Store, Truck, Wallet, type LucideIcon } from 'lucide-react';

/** Ikon per kategori berdasarkan slug dari API; kategori baru memakai ikon umum. */
const CATEGORY_ICON: Record<string, LucideIcon> = {
  administrasi: ClipboardList, 'keuangan-akuntansi': Wallet, 'pariwisata-perhotelan': Hotel,
  pendidikan: GraduationCap, 'penjualan-pemasaran': Store, 'teknologi-informasi': Code2, operasional: Truck,
};

export const categoryIcon = (slug: string): LucideIcon => CATEGORY_ICON[slug] ?? Building2;
