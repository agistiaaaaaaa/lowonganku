import {
  BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Put,
} from '@nestjs/common';
import { AllowRoles, Identity, InternalIdentity, MAX_RESUME_BYTES, ResumeFilePayload, Role, SERVICE_ROLE } from '@lowonganku/common';
import { randomUUID } from 'crypto';
import { PrismaService } from './prisma.service';
import { EducationDto, ResumeDto, SkillDto, UpdateProfileDto, UploadResumeDto } from './dto';

const MAX_UPLOADED_RESUMES = 5;

const PROFILE_INCLUDE = {
  user: { select: { email: true } },
  educations: { orderBy: { startYear: 'desc' as const } },
  skills: { orderBy: { name: 'asc' as const } },
  resumes: { orderBy: { uploadedAt: 'desc' as const } },
};

/** Bentuk publik profil. Password hash tidak pernah ikut. */
function toPublic(p: any) {
  return {
    id: p.userId,
    profileId: p.id,
    email: p.user.email,
    fullName: p.fullName,
    phone: p.phone,
    city: p.city,
    address: p.address,
    birthDate: p.birthDate,
    summary: p.summary,
    educations: p.educations.map((e: any) => ({ ...e, gpa: e.gpa === null ? null : Number(e.gpa) })),
    skills: p.skills,
    resumes: p.resumes,
    updatedAt: p.updatedAt,
  };
}

function assertYears(dto: EducationDto) {
  if (dto.endYear != null && dto.endYear < dto.startYear) throw new BadRequestException('Tahun selesai tidak boleh sebelum tahun mulai');
}

@Controller('pencari')
export class PencariController {
  constructor(private readonly prisma: PrismaService) {}

  private async profileOf(userId: string) {
    const profile = await this.prisma.seekerProfile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Profil pencari tidak ditemukan');
    return profile;
  }

  // ---------- Profil milik sendiri (userId SELALU dari token, bukan dari body) ----------
  @Get('me')
  @AllowRoles(Role.PENCARI)
  async me(@Identity() id: InternalIdentity) {
    const p = await this.prisma.seekerProfile.findUnique({ where: { userId: id.sub }, include: PROFILE_INCLUDE });
    if (!p) throw new NotFoundException('Profil pencari tidak ditemukan');
    return toPublic(p);
  }

  @Put('me')
  @AllowRoles(Role.PENCARI)
  async updateMe(@Identity() id: InternalIdentity, @Body() dto: UpdateProfileDto) {
    await this.profileOf(id.sub);
    const p = await this.prisma.seekerProfile.update({
      where: { userId: id.sub },
      data: { ...dto, birthDate: dto.birthDate === undefined ? undefined : dto.birthDate ? new Date(dto.birthDate) : null },
      include: PROFILE_INCLUDE,
    });
    return toPublic(p);
  }

  // ---------- Pendidikan ----------
  @Get('me/pendidikan')
  @AllowRoles(Role.PENCARI)
  async listEdu(@Identity() id: InternalIdentity) {
    const p = await this.profileOf(id.sub);
    return this.prisma.education.findMany({ where: { profileId: p.id }, orderBy: { startYear: 'desc' } });
  }

  @Post('me/pendidikan')
  @AllowRoles(Role.PENCARI)
  async addEdu(@Identity() id: InternalIdentity, @Body() dto: EducationDto) {
    assertYears(dto);
    const p = await this.profileOf(id.sub);
    return this.prisma.education.create({ data: { ...dto, profileId: p.id } });
  }

  @Put('me/pendidikan/:eduId')
  @AllowRoles(Role.PENCARI)
  async updateEdu(@Identity() id: InternalIdentity, @Param('eduId', ParseUUIDPipe) eduId: string, @Body() dto: EducationDto) {
    assertYears(dto);
    await this.ownedOrThrow('education', eduId, id.sub);
    return this.prisma.education.update({ where: { id: eduId }, data: dto });
  }

  @Delete('me/pendidikan/:eduId')
  @AllowRoles(Role.PENCARI)
  @HttpCode(204)
  async deleteEdu(@Identity() id: InternalIdentity, @Param('eduId', ParseUUIDPipe) eduId: string) {
    await this.ownedOrThrow('education', eduId, id.sub);
    await this.prisma.education.delete({ where: { id: eduId } });
  }

  // ---------- Keahlian ----------
  @Get('me/keahlian')
  @AllowRoles(Role.PENCARI)
  async listSkill(@Identity() id: InternalIdentity) {
    const p = await this.profileOf(id.sub);
    return this.prisma.skill.findMany({ where: { profileId: p.id }, orderBy: { name: 'asc' } });
  }

  @Post('me/keahlian')
  @AllowRoles(Role.PENCARI)
  async addSkill(@Identity() id: InternalIdentity, @Body() dto: SkillDto) {
    const p = await this.profileOf(id.sub);
    return this.prisma.skill.create({ data: { ...dto, profileId: p.id } });
  }

  @Delete('me/keahlian/:skillId')
  @AllowRoles(Role.PENCARI)
  @HttpCode(204)
  async deleteSkill(@Identity() id: InternalIdentity, @Param('skillId', ParseUUIDPipe) skillId: string) {
    await this.ownedOrThrow('skill', skillId, id.sub);
    await this.prisma.skill.delete({ where: { id: skillId } });
  }

  // ---------- Resume / CV ----------
  @Get('me/resume')
  @AllowRoles(Role.PENCARI)
  async listResume(@Identity() id: InternalIdentity) {
    const p = await this.profileOf(id.sub);
    return this.prisma.resume.findMany({ where: { profileId: p.id }, orderBy: { uploadedAt: 'desc' } });
  }

  @Post('me/resume')
  @AllowRoles(Role.PENCARI)
  async addResume(@Identity() id: InternalIdentity, @Body() dto: ResumeDto) {
    const p = await this.profileOf(id.sub);
    return this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) await tx.resume.updateMany({ where: { profileId: p.id }, data: { isPrimary: false } });
      return tx.resume.create({ data: { ...dto, profileId: p.id } });
    });
  }

  @Post('me/resume/upload')
  @AllowRoles(Role.PENCARI)
  async uploadResume(@Identity() id: InternalIdentity, @Body() dto: UploadResumeDto) {
    const data = Buffer.from(dto.data, 'base64');
    if (data.length > MAX_RESUME_BYTES) throw new BadRequestException('Ukuran CV maksimal 5 MB');
    // Jenis berkas ditentukan dari isinya; nama dan Content-Type dari client bisa dipalsukan.
    if (data.subarray(0, 5).toString('latin1') !== '%PDF-') throw new BadRequestException('CV harus berupa berkas PDF');
    const p = await this.profileOf(id.sub);
    const uploaded = await this.prisma.resume.count({ where: { profileId: p.id, fileName: { not: null } } });
    if (uploaded >= MAX_UPLOADED_RESUMES) {
      throw new BadRequestException(`Maksimal ${MAX_UPLOADED_RESUMES} CV unggahan. Hapus salah satu terlebih dahulu.`);
    }
    const resumeId = randomUUID();
    return this.prisma.$transaction(async (tx) => {
      if (dto.isPrimary) await tx.resume.updateMany({ where: { profileId: p.id }, data: { isPrimary: false } });
      return tx.resume.create({
        data: {
          id: resumeId, profileId: p.id, title: dto.title, isPrimary: dto.isPrimary,
          fileUrl: `/api/v1/pencari/resume/${resumeId}/file`, // path di Gateway, wajib login
          fileName: dto.fileName, fileSize: data.length, file: { create: { data } },
        },
      });
    });
  }

  /** Isi PDF untuk Gateway. Gateway memeriksa apakah peminta adalah pemilik atau perusahaan yang dilamar. */
  @Get('resume/:resumeId/file')
  @AllowRoles(SERVICE_ROLE)
  async resumeFile(@Param('resumeId', ParseUUIDPipe) resumeId: string): Promise<ResumeFilePayload> {
    const r = await this.prisma.resume.findUnique({ where: { id: resumeId }, include: { file: true, profile: { select: { userId: true } } } });
    if (!r?.file) throw new NotFoundException('Berkas CV tidak ditemukan');
    return { ownerId: r.profile.userId, fileName: r.fileName ?? 'cv.pdf', data: Buffer.from(r.file.data).toString('base64') };
  }

  @Delete('me/resume/:resumeId')
  @AllowRoles(Role.PENCARI)
  @HttpCode(204)
  async deleteResume(@Identity() id: InternalIdentity, @Param('resumeId', ParseUUIDPipe) resumeId: string) {
    await this.ownedOrThrow('resume', resumeId, id.sub);
    await this.prisma.resume.delete({ where: { id: resumeId } });
  }

  // ---------- Profil berdasarkan ID (untuk komposisi & perusahaan) ----------
  /**
   * SERVICE: dipakai service-lamaran untuk endpoint komposisi.
   * PERUSAHAAN: Gateway sudah memastikan pencari ini melamar ke lowongan perusahaan tersebut.
   */
  @Get(':userId')
  @AllowRoles(SERVICE_ROLE, Role.PERUSAHAAN)
  async byId(@Param('userId', ParseUUIDPipe) userId: string) {
    const p = await this.prisma.seekerProfile.findUnique({ where: { userId }, include: PROFILE_INCLUDE });
    if (!p) throw new NotFoundException('Pencari tidak ditemukan');
    return toPublic(p);
  }

  private async ownedOrThrow(model: 'education' | 'skill' | 'resume', rowId: string, userId: string) {
    const row = await (this.prisma[model] as any).findUnique({
      where: { id: rowId },
      include: { profile: { select: { userId: true } } },
    });
    if (!row) throw new NotFoundException('Data tidak ditemukan');
    if (row.profile.userId !== userId) throw new ForbiddenException('Bukan milik Anda');
  }
}
