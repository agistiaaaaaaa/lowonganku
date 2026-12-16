import {
  BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ApplicationStatus, InternalIdentity, Role, SERVICE_ROLE, canTransition, isDeadlinePassed } from '@lowonganku/common';
import { PrismaService } from './prisma.service';
import { UpstreamClient } from './upstream.client';
import { CreateApplicationDto, ListApplicationQuery, UpdateStatusDto } from './dto';

@Injectable()
export class LamaranService {
  constructor(private readonly prisma: PrismaService, private readonly upstream: UpstreamClient) {}

  async create(id: InternalIdentity, dto: CreateApplicationDto) {
    // Validasi lintas service: lowongan harus ada dan masih dibuka.
    const vacancy = await this.upstream.getVacancy(dto.vacancyId);
    if (vacancy.deletedAt || vacancy.status !== 'OPEN') {
      throw new BadRequestException('Lowongan sudah ditutup');
    }
    if (isDeadlinePassed(vacancy.deadline)) throw new BadRequestException('Batas waktu lamaran sudah lewat');
    const exists = await this.prisma.application.findUnique({
      where: { seekerId_vacancyId: { seekerId: id.sub, vacancyId: dto.vacancyId } },
    });
    if (exists) throw new ConflictException('Anda sudah melamar lowongan ini');
    // CV harus milik pelamar sendiri (data CV ada di service-pencari).
    if (dto.resumeId) {
      const seeker = await this.upstream.getSeeker(id.sub);
      if (!seeker.resumes.some((r) => r.id === dto.resumeId)) throw new BadRequestException('CV tidak ditemukan di profil Anda');
    }

    return this.prisma.application.create({
      data: {
        seekerId: id.sub, // dari token
        vacancyId: vacancy.id,
        companyId: vacancy.companyId, // snapshot pemilik lowongan saat melamar
        resumeId: dto.resumeId,
        coverLetter: dto.coverLetter,
        histories: {
          create: { fromStatus: null, toStatus: 'PENDING', changedById: id.sub, changedByRole: Role.PENCARI, note: 'Lamaran dikirim' },
        },
      },
      include: { histories: { orderBy: { changedAt: 'asc' } } },
    });
  }

  async list(id: InternalIdentity, q: ListApplicationQuery) {
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;
    const where: any = {};
    if (id.role === Role.PENCARI) where.seekerId = id.sub;
    else if (id.role === Role.PERUSAHAAN) where.companyId = id.companyId;
    else throw new ForbiddenException();
    if (q.vacancyId) where.vacancyId = q.vacancyId;
    if (q.status) where.status = q.status;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.application.findMany({ where, orderBy: { appliedAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.application.count({ where }),
    ]);
    return { items, total, page, limit };
  }

  /** Ambil lamaran + cek hak akses: pemilik lamaran, perusahaan pemilik lowongan, atau SERVICE. */
  async getAuthorized(id: InternalIdentity, applicationId: string) {
    const app = await this.prisma.application.findUnique({
      where: { id: applicationId },
      include: { histories: { orderBy: { changedAt: 'asc' } } },
    });
    if (!app) throw new NotFoundException('Lamaran tidak ditemukan');
    const allowed =
      id.role === SERVICE_ROLE ||
      (id.role === Role.PENCARI && app.seekerId === id.sub) ||
      (id.role === Role.PERUSAHAAN && app.companyId === id.companyId);
    if (!allowed) throw new ForbiddenException('Anda tidak berhak mengakses lamaran ini');
    return app;
  }

  async updateStatus(id: InternalIdentity, applicationId: string, dto: UpdateStatusDto) {
    const app = await this.getAuthorized(id, applicationId);
    if (id.role !== Role.PERUSAHAAN) throw new ForbiddenException('Hanya perusahaan yang dapat mengubah status');
    const from = app.status as ApplicationStatus;
    if (!canTransition(from, dto.status)) {
      throw new BadRequestException(`Transisi status ${from} -> ${dto.status} tidak diizinkan`);
    }
    return this.prisma.$transaction(async (tx) => {
      // Optimistic check: status belum berubah sejak dibaca.
      const res = await tx.application.updateMany({ where: { id: app.id, status: from }, data: { status: dto.status } });
      if (res.count !== 1) throw new ConflictException('Status lamaran sudah diubah oleh proses lain');
      await tx.applicationHistory.create({
        data: { applicationId: app.id, fromStatus: from, toStatus: dto.status, note: dto.note, changedById: id.sub, changedByRole: Role.PERUSAHAAN },
      });
      return tx.application.findUnique({ where: { id: app.id }, include: { histories: { orderBy: { changedAt: 'asc' } } } });
    });
  }

  /**
   * ENDPOINT KOMPOSISI: menggabungkan data dari 3 service.
   *  1. Data lamaran dari db_lamaran (service ini)
   *  2. Profil pencari dari service-pencari (HTTP)
   *  3. Lowongan + perusahaan dari service-lowongan (HTTP)
   * Panggilan 2 & 3 berjalan paralel dengan timeout. Jika salah satu gagal -> error, TIDAK ada data dummy.
   */
  async composite(id: InternalIdentity, applicationId: string) {
    const app = await this.getAuthorized(id, applicationId);
    const [seekerRes, vacancyRes] = await Promise.allSettled([
      this.upstream.getSeeker(app.seekerId),
      this.upstream.getVacancy(app.vacancyId),
    ]);

    const failures = [seekerRes, vacancyRes]
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .map((r) => r.reason);
    if (failures.length) {
      const details = failures.map((e) => {
        const resp = e instanceof HttpException ? (e.getResponse() as any) : {};
        return { service: resp.service ?? 'unknown', status: e instanceof HttpException ? e.getStatus() : 500, message: resp.message ?? String(e) };
      });
      throw new ServiceUnavailableException({
        statusCode: 503,
        message: 'Data lamaran lengkap tidak dapat disusun karena service terkait gagal',
        failedServices: details,
      });
    }
    const seeker = (seekerRes as PromiseFulfilledResult<any>).value;
    const job = (vacancyRes as PromiseFulfilledResult<any>).value;

    return {
      application: {
        id: app.id,
        status: app.status,
        coverLetter: app.coverLetter,
        resumeId: app.resumeId,
        appliedAt: app.appliedAt,
        updatedAt: app.updatedAt,
        histories: app.histories,
      },
      seeker: {
        id: seeker.id,
        name: seeker.fullName,
        email: seeker.email,
        phone: seeker.phone ?? null,
        city: seeker.city ?? null,
        summary: seeker.summary ?? null,
        educations: seeker.educations,
        skills: seeker.skills,
        resume: seeker.resumes.find((r: any) => r.id === app.resumeId) ?? null,
      },
      job: {
        id: job.id,
        title: job.title,
        location: job.location,
        employmentType: job.employmentType,
        status: job.deletedAt ? 'DELETED' : job.status,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        category: job.category?.name ?? null,
        company: job.company.name,
        companyDetail: job.company,
      },
      sources: ['service-lamaran', 'service-pencari', 'service-lowongan'],
    };
  }

  /** Apakah pencari tertentu pernah melamar ke perusahaan ini (untuk otorisasi lihat profil pelamar). */
  async relation(id: InternalIdentity, seekerId: string) {
    const count = await this.prisma.application.count({ where: { seekerId, companyId: id.companyId } });
    return { related: count > 0 };
  }
}
