import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { AllowRoles, Identity, InternalIdentity, Role, SERVICE_ROLE } from '@lowonganku/common';
import { LamaranService } from './lamaran.service';
import { CreateApplicationDto, ListApplicationQuery, UpdateStatusDto } from './dto';

@Controller('lamaran')
export class LamaranController {
  constructor(private readonly svc: LamaranService) {}

  @Post()
  @AllowRoles(Role.PENCARI)
  create(@Identity() id: InternalIdentity, @Body() dto: CreateApplicationDto) {
    return this.svc.create(id, dto);
  }

  @Get()
  @AllowRoles(Role.PENCARI, Role.PERUSAHAAN)
  list(@Identity() id: InternalIdentity, @Query() q: ListApplicationQuery) {
    return this.svc.list(id, q);
  }

  @Get('relasi/:seekerId')
  @AllowRoles(Role.PERUSAHAAN)
  relation(@Identity() id: InternalIdentity, @Param('seekerId', ParseUUIDPipe) seekerId: string) {
    return this.svc.relation(id, seekerId);
  }

  @Get(':id')
  @AllowRoles(Role.PENCARI, Role.PERUSAHAAN, SERVICE_ROLE)
  detail(@Identity() id: InternalIdentity, @Param('id', ParseUUIDPipe) appId: string) {
    return this.svc.getAuthorized(id, appId);
  }

  @Get(':id/lengkap')
  @AllowRoles(Role.PENCARI, Role.PERUSAHAAN)
  composite(@Identity() id: InternalIdentity, @Param('id', ParseUUIDPipe) appId: string) {
    return this.svc.composite(id, appId);
  }

  @Patch(':id/status')
  @AllowRoles(Role.PERUSAHAAN)
  updateStatus(@Identity() id: InternalIdentity, @Param('id', ParseUUIDPipe) appId: string, @Body() dto: UpdateStatusDto) {
    return this.svc.updateStatus(id, appId, dto);
  }
}
