import { PrismaClient } from '../generated/prisma';

const prisma = new PrismaClient();
const categories = [
  ['Teknologi Informasi', 'teknologi-informasi'],
  ['Administrasi', 'administrasi'],
  ['Pariwisata & Perhotelan', 'pariwisata-perhotelan'],
  ['Penjualan & Pemasaran', 'penjualan-pemasaran'],
  ['Keuangan & Akuntansi', 'keuangan-akuntansi'],
  ['Pendidikan', 'pendidikan'],
  ['Operasional', 'operasional'],
];

async function main() {
  for (const [name, slug] of categories) {
    await prisma.jobCategory.upsert({ where: { slug }, update: { name }, create: { name, slug } });
  }
  console.log(`Seed kategori: ${categories.length}`);
}
main().finally(() => prisma.$disconnect());
