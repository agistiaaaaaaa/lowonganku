import { Body, Controller, Delete, ForbiddenException, Get, HttpCode, Param, ParseUUIDPipe, Post, Put } from '@nestjs/common';
import { Role } from '@lowonganku/common';
import { CurrentUser, Roles } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { ServicesClient } from '../services.client';
import { KeahlianDto, PendidikanDto, ResumeDto, UpdateProfilDto } from './dto';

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
