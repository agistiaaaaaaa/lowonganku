import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { Role } from '@lowonganku/common';
import { CurrentUser, Roles } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { ServicesClient } from '../services.client';
import { CreateLamaranDto, LamaranQuery, UpdateStatusDto } from './dto';

const S = 'service-lamaran';

@Controller({ path: 'lamaran', version: '1' })
export class LamaranController {
  constructor(private readonly services: ServicesClient) {}

  @Post() @Roles(Role.PENCARI)
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateLamaranDto) {
    return this.services.call(S, '/lamaran', u, { method: 'POST', body: dto });
  }

  /** PENCARI: lamaran miliknya. PERUSAHAAN: lamaran ke lowongan miliknya. */
  @Get() @Roles(Role.PENCARI, Role.PERUSAHAAN)
  list(@CurrentUser() u: AuthUser, @Query() q: LamaranQuery) {
    return this.services.call(S, '/lamaran', u, { query: { ...q } as any });
  }

  @Get(':id') @Roles(Role.PENCARI, Role.PERUSAHAAN)
  detail(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.services.call(S, `/lamaran/${id}`, u);
  }

  /** Endpoint komposisi: service-lamaran menggabungkan data service-pencari + service-lowongan. */
  @Get(':id/lengkap') @Roles(Role.PENCARI, Role.PERUSAHAAN)
  lengkap(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.services.call(S, `/lamaran/${id}/lengkap`, u, { timeoutMs: 8000 });
  }

  @Patch(':id/status') @Roles(Role.PERUSAHAAN)
  updateStatus(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateStatusDto) {
    return this.services.call(S, `/lamaran/${id}/status`, u, { method: 'PATCH', body: dto });
  }
}
