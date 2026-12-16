import {
  BadRequestException, Body, Controller, Delete, ForbiddenException, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, Put,
  StreamableFile, UploadedFile, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_RESUME_BYTES, ResumeFilePayload, Role } from '@lowonganku/common';
import { CurrentUser, Roles } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { ServicesClient } from '../services.client';
import { KeahlianDto, PendidikanDto, ResumeDto, UpdateProfilDto, UploadResumeDto } from './dto';

const S = 'service-pencari';

@Controller({ path: 'pencari', version: '1' })
export class PencariController {
  constructor(private readonly services: ServicesClient) {}

  @Get('profil') @Roles(Role.PENCARI)
  profil(@CurrentUser() u: AuthUser) {
    return this.services.call(S, '/pencari/me', u);
  }
  @Put('profil') @Roles(Role.PENCARI)
  updateProfil(@CurrentUser() u: AuthUser, @Body() dto: UpdateProfilDto) {
    return this.services.call(S, '/pencari/me', u, { method: 'PUT', body: dto });
  }

  @Get('pendidikan') @Roles(Role.PENCARI)
  listPendidikan(@CurrentUser() u: AuthUser) {
    return this.services.call(S, '/pencari/me/pendidikan', u);
  }
  @Post('pendidikan') @Roles(Role.PENCARI)
  addPendidikan(@CurrentUser() u: AuthUser, @Body() dto: PendidikanDto) {
    return this.services.call(S, '/pencari/me/pendidikan', u, { method: 'POST', body: dto });
  }
  @Put('pendidikan/:id') @Roles(Role.PENCARI)
  updatePendidikan(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PendidikanDto) {
    return this.services.call(S, `/pencari/me/pendidikan/${id}`, u, { method: 'PUT', body: dto });
  }
  @Delete('pendidikan/:id') @Roles(Role.PENCARI) @HttpCode(204)
  async deletePendidikan(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.services.call(S, `/pencari/me/pendidikan/${id}`, u, { method: 'DELETE' });
  }

  @Get('keahlian') @Roles(Role.PENCARI)
  listKeahlian(@CurrentUser() u: AuthUser) {
    return this.services.call(S, '/pencari/me/keahlian', u);
  }
  @Post('keahlian') @Roles(Role.PENCARI)
  addKeahlian(@CurrentUser() u: AuthUser, @Body() dto: KeahlianDto) {
    return this.services.call(S, '/pencari/me/keahlian', u, { method: 'POST', body: dto });
  }
  @Delete('keahlian/:id') @Roles(Role.PENCARI) @HttpCode(204)
  async deleteKeahlian(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.services.call(S, `/pencari/me/keahlian/${id}`, u, { method: 'DELETE' });
  }

  @Get('resume') @Roles(Role.PENCARI)
  listResume(@CurrentUser() u: AuthUser) {
    return this.services.call(S, '/pencari/me/resume', u);
  }
  @Post('resume') @Roles(Role.PENCARI)
  addResume(@CurrentUser() u: AuthUser, @Body() dto: ResumeDto) {
    return this.services.call(S, '/pencari/me/resume', u, { method: 'POST', body: dto });
  }
  /** Unggah CV PDF: multipart/form-data dengan field file, title, isPrimary. */
  @Post('resume/upload') @Roles(Role.PENCARI)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_RESUME_BYTES, files: 1, fields: 5 } }))
  uploadResume(
    @CurrentUser() u: AuthUser,
    @Body() dto: UploadResumeDto,
    @UploadedFile() file?: { originalname: string; buffer: Buffer },
  ) {
    if (!file?.buffer.length) throw new BadRequestException('Berkas CV wajib dilampirkan');
    // multer membaca nama berkas sebagai latin1.
    const fileName = Buffer.from(file.originalname, 'latin1').toString('utf8').slice(-200);
    return this.services.call(S, '/pencari/me/resume/upload', u, {
      method: 'POST', timeoutMs: 15000, body: { ...dto, fileName, data: file.buffer.toString('base64') },
    });
  }

  /** PENCARI: CV miliknya. PERUSAHAAN: CV pencari yang pernah melamar ke perusahaan ini. */
  @Get('resume/:id/file') @Roles(Role.PENCARI, Role.PERUSAHAAN)
  @Header('Cache-Control', 'private, no-store')
  async resumeFile(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const file = await this.services.call<ResumeFilePayload>(S, `/pencari/resume/${id}/file`, 'SERVICE', { timeoutMs: 15000 });
    const allowed = u.role === Role.PENCARI
      ? file.ownerId === u.sub
      : (await this.services.call<{ related: boolean }>('service-lamaran', `/lamaran/relasi/${file.ownerId}`, u)).related;
    if (!allowed) throw new ForbiddenException('Anda tidak berhak membuka CV ini');
    return new StreamableFile(Buffer.from(file.data, 'base64'), {
      type: 'application/pdf',
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    });
  }

  @Delete('resume/:id') @Roles(Role.PENCARI) @HttpCode(204)
  async deleteResume(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.services.call(S, `/pencari/me/resume/${id}`, u, { method: 'DELETE' });
  }

  /**
   * Profil pelamar untuk perusahaan. Diizinkan hanya jika pencari tsb pernah melamar
   * ke lowongan perusahaan ini (dicek ke service-lamaran).
   */
  @Get(':id') @Roles(Role.PERUSAHAAN)
  async byId(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    const rel = await this.services.call<{ related: boolean }>('service-lamaran', `/lamaran/relasi/${id}`, u);
    if (!rel.related) throw new ForbiddenException('Pencari ini tidak melamar ke lowongan perusahaan Anda');
    return this.services.call(S, `/pencari/${id}`, u);
  }
}
