import { Body, Controller, Get, Put } from '@nestjs/common';
import { Role } from '@lowonganku/common';
import { CurrentUser, Public, Roles } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { ServicesClient } from '../services.client';
import { UpdatePerusahaanDto } from './dto';

@Controller({ version: '1' })
export class PerusahaanController {
  constructor(private readonly services: ServicesClient) {}

  @Get('perusahaan/profil') @Roles(Role.PERUSAHAAN)
  profil(@CurrentUser() u: AuthUser) {
    return this.services.call('service-lowongan', '/perusahaan/me', u);
  }

  @Put('perusahaan/profil') @Roles(Role.PERUSAHAAN)
  update(@CurrentUser() u: AuthUser, @Body() dto: UpdatePerusahaanDto) {
    return this.services.call('service-lowongan', '/perusahaan/me', u, { method: 'PUT', body: dto });
  }

  @Public() @Get('kategori')
  kategori() {
    return this.services.call('service-lowongan', '/kategori', 'SERVICE');
  }
}
