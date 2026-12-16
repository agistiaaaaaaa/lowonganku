import {
  Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe,
  Post, Put, Query, BadRequestException,
} from '@nestjs/common';
import { AllowRoles, Identity, InternalIdentity, Role, SERVICE_ROLE, isDeadlinePassed, todayDate } from '@lowonganku/common';
import { PrismaService } from './prisma.service';
import { CreateVacancyDto, ListVacancyQuery, UpdateVacancyDto } from './dto';

const VACANCY_INCLUDE = {
  company: { select: { id: true, name: true, city: true, industry: true, website: true } },
  category: { select: { id: true, name: true, slug: true } },
  requirements: true,
};

const ALL_ROLES = [SERVICE_ROLE, Role.PENCARI, Role.PERUSAHAAN] as const;

@Controller()
export class LowonganController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('kategori')
  @AllowRoles(...ALL_ROLES)
  categories() {
    return this.prisma.jobCategory.findMany({ orderBy: { name: 'asc' } });
  }

  /** Daftar lowongan publik (status OPEN, tidak terhapus, belum lewat batas lamaran). Mengembalikan items + total; Gateway yang membentuk kontrak v1/v2. */
  @Get('lowongan')
  @AllowRoles(...ALL_ROLES)
  async list(@Query() q: ListVacancyQuery) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 10;
    const where: any = {
      status: 'OPEN', deletedAt: null,
      AND: [{ OR: [{ deadline: null }, { deadline: { gte: todayDate() } }] }],
    };
    if (q.q) where.OR = [{ title: { contains: q.q } }, { description: { contains: q.q } }];
    if (q.lokasi) where.location = { contains: q.lokasi };
    if (q.tipe) where.employmentType = q.tipe;
    if (q.kategori) where.category = { slug: q.kategori };
    if (q.companyId) where.companyId = q.companyId;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.jobVacancy.findMany({
        where, include: VACANCY_INCLUDE, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit,
      }),
      this.prisma.jobVacancy.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  /** Lowongan milik perusahaan login (semua status kecuali yang dihapus). */
  @Get('lowongan/saya')
  @AllowRoles(Role.PERUSAHAAN)
  mine(@Identity() id: InternalIdentity) {
    return this.prisma.jobVacancy.findMany({
      where: { companyId: id.companyId!, deletedAt: null },
      include: VACANCY_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('lowongan/:id')
  @AllowRoles(...ALL_ROLES)
  async detail(@Param('id', ParseUUIDPipe) vacancyId: string, @Identity() id: InternalIdentity) {
    const v = await this.prisma.jobVacancy.findUnique({ where: { id: vacancyId }, include: VACANCY_INCLUDE });
    // SERVICE (mis. komposisi lamaran) tetap boleh melihat lowongan yang sudah ditutup/dihapus agar riwayat lamaran utuh.
    const visible = v && (id.role === SERVICE_ROLE || (!v.deletedAt && (v.status === 'OPEN' || v.companyId === id.companyId)));
    if (!v || !visible) throw new NotFoundException('Lowongan tidak ditemukan');
    return v;
  }

  @Post('lowongan')
  @AllowRoles(Role.PERUSAHAAN)
  create(@Identity() id: InternalIdentity, @Body() dto: CreateVacancyDto) {
    this.assertSalary(dto.salaryMin, dto.salaryMax);
    if ((dto.status ?? 'OPEN') === 'OPEN') this.assertDeadline(dto.deadline);
    const { requirements, deadline, ...rest } = dto;
    return this.prisma.jobVacancy.create({
      data: {
        ...rest,
        deadline: deadline ? new Date(deadline) : undefined,
        companyId: id.companyId!, // dari token
        requirements: requirements ? { create: requirements } : undefined,
      },
      include: VACANCY_INCLUDE,
    });
  }

  @Put('lowongan/:id')
  @AllowRoles(Role.PERUSAHAAN)
  async update(@Identity() id: InternalIdentity, @Param('id', ParseUUIDPipe) vacancyId: string, @Body() dto: UpdateVacancyDto) {
    const existing = await this.ownedOrThrow(vacancyId, id);
    // undefined = tidak diubah, null = dikosongkan
    this.assertSalary(
      dto.salaryMin === undefined ? existing.salaryMin : dto.salaryMin,
      dto.salaryMax === undefined ? existing.salaryMax : dto.salaryMax,
    );
    const nextDeadline = dto.deadline === undefined ? existing.deadline : dto.deadline ? new Date(dto.deadline) : null;
    const reopened = dto.status === 'OPEN' && existing.status !== 'OPEN';
    const deadlineChanged = nextDeadline?.getTime() !== existing.deadline?.getTime();
    // Lowongan yang sudah lewat batas tetap boleh diedit isinya, tetapi tidak boleh dibuka ulang tanpa batas baru.
    if ((dto.status ?? existing.status) === 'OPEN' && (reopened || deadlineChanged)) this.assertDeadline(nextDeadline);
    const { requirements, deadline, ...rest } = dto;
    return this.prisma.$transaction(async (tx) => {
      if (requirements) {
        await tx.jobRequirement.deleteMany({ where: { vacancyId } });
      }
      return tx.jobVacancy.update({
        where: { id: vacancyId },
        data: {
          ...rest,
          deadline: deadline === undefined ? undefined : nextDeadline,
          requirements: requirements ? { create: requirements } : undefined,
        },
        include: VACANCY_INCLUDE,
      });
    });
  }

  /** Soft delete: lowongan dinonaktifkan agar lamaran yang sudah ada tetap dapat ditelusuri. */
  @Delete('lowongan/:id')
  @AllowRoles(Role.PERUSAHAAN)
  @HttpCode(204)
  async remove(@Identity() id: InternalIdentity, @Param('id', ParseUUIDPipe) vacancyId: string) {
    await this.ownedOrThrow(vacancyId, id);
    await this.prisma.jobVacancy.update({ where: { id: vacancyId }, data: { deletedAt: new Date(), status: 'CLOSED' } });
  }

  private async ownedOrThrow(vacancyId: string, id: InternalIdentity) {
    const v = await this.prisma.jobVacancy.findUnique({ where: { id: vacancyId } });
    if (!v || v.deletedAt) throw new NotFoundException('Lowongan tidak ditemukan');
    if (v.companyId !== id.companyId) throw new ForbiddenException('Lowongan ini bukan milik perusahaan Anda');
    return v;
  }

  private assertDeadline(deadline?: string | Date | null) {
    if (isDeadlinePassed(deadline)) throw new BadRequestException('Batas lamaran sudah lewat. Pilih tanggal hari ini atau setelahnya.');
  }

  private assertSalary(min?: number | null, max?: number | null) {
    if (min != null && max != null && min > max) {
      throw new BadRequestException('salaryMin tidak boleh lebih besar dari salaryMax');
    }
  }
}
