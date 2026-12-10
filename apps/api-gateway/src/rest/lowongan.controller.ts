import {
  Body, Controller, Delete, Get, Header, HttpCode, NotFoundException, Param, ParseUUIDPipe, Post, Put, Query,
} from '@nestjs/common';
import { Role } from '@lowonganku/common';
import { CurrentUser, Public, Roles } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { ServicesClient } from '../services.client';
import { CreateLowonganDto, LowonganQuery, UpdateLowonganDto } from './dto';
import { VacancyList, toV1Item, toV2List } from './lowongan.mapper';

const S = 'service-lowongan';

/** /api/v1/lowongan */
@Controller({ path: 'lowongan', version: '1' })
export class LowonganV1Controller {
  constructor(private readonly services: ServicesClient) {}

  /** v1: mengembalikan ARRAY datar (kontrak lama, dipertahankan untuk kompatibilitas). */
  @Public() @Get()
  @Header('X-API-Version', '1')
  @Header('Deprecation', 'true')
  @Header('Link', '</api/v2/lowongan>; rel="successor-version"')
  async list(@Query() q: LowonganQuery) {
    const r = await this.services.call<VacancyList>(S, '/lowongan', 'SERVICE', { query: { ...q } as any });
    return r.items.map(toV1Item);
  }

  @Get('saya') @Roles(Role.PERUSAHAAN)
  mine(@CurrentUser() u: AuthUser) {
    return this.services.call(S, '/lowongan/saya', u);
  }

  @Public() @Get(':id')
  async detail(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() u?: AuthUser) {
    const v = await this.services.call<any>(S, `/lowongan/${id}`, 'SERVICE');
    const isOwner = u?.role === Role.PERUSAHAAN && u.companyId === v.companyId;
    if (v.deletedAt || (v.status !== 'OPEN' && !isOwner)) throw new NotFoundException('Lowongan tidak ditemukan');
    const { deletedAt, ...rest } = v;
    return rest;
  }

  @Post() @Roles(Role.PERUSAHAAN)
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateLowonganDto) {
    return this.services.call(S, '/lowongan', u, { method: 'POST', body: dto });
  }

  @Put(':id') @Roles(Role.PERUSAHAAN)
  update(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLowonganDto) {
    return this.services.call(S, `/lowongan/${id}`, u, { method: 'PUT', body: dto });
  }

  @Delete(':id') @Roles(Role.PERUSAHAAN) @HttpCode(204)
  async remove(@CurrentUser() u: AuthUser, @Param('id', ParseUUIDPipe) id: string) {
    await this.services.call(S, `/lowongan/${id}`, u, { method: 'DELETE' });
  }
}

/** /api/v2/lowongan: kontrak BARU (breaking change) */
@Controller({ path: 'lowongan', version: '2' })
export class LowonganV2Controller {
  constructor(private readonly services: ServicesClient) {}

  @Public() @Get()
  @Header('X-API-Version', '2')
  async list(@Query() q: LowonganQuery) {
    const r = await this.services.call<VacancyList>(S, '/lowongan', 'SERVICE', { query: { ...q } as any });
    return toV2List(r);
  }
}
