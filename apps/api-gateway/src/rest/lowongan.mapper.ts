/** Kontrak respons lowongan per versi API. */

export interface VacancyList {
  items: any[];
  total: number;
  page: number;
  limit: number;
}

/** v1: array datar; nama perusahaan sebagai field string. */
export function toV1Item(v: any) {
  return {
    id: v.id,
    title: v.title,
    companyId: v.companyId,
    companyName: v.company?.name ?? null,
    location: v.location,
    employmentType: v.employmentType,
    salaryMin: v.salaryMin,
    salaryMax: v.salaryMax,
    category: v.category?.name ?? null,
    status: v.status,
    deadline: v.deadline,
    createdAt: v.createdAt,
  };
}

/** v2: envelope paginasi + objek company & salary bersarang. */
export function toV2List(r: VacancyList) {
  return {
    data: r.items.map((v) => ({
      id: v.id,
      title: v.title,
      company: { id: v.company.id, name: v.company.name, city: v.company.city ?? null },
      location: v.location,
      employmentType: v.employmentType,
      salary: v.salaryMin === null && v.salaryMax === null ? null : { min: v.salaryMin, max: v.salaryMax, currency: 'IDR' },
      category: v.category ? { name: v.category.name, slug: v.category.slug } : null,
      status: v.status,
      deadline: v.deadline,
      createdAt: v.createdAt,
    })),
    meta: { page: r.page, limit: r.limit, total: r.total, totalPages: Math.max(1, Math.ceil(r.total / r.limit)) },
  };
}
