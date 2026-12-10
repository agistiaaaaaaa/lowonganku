import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import { AllowRoles, Identity, InternalIdentity, Role, SERVICE_ROLE } from '@lowonganku/common';
import { PrismaService } from './prisma.service';
import { UpdateCompanyDto } from './dto';

@Controller('perusahaan')
export class PerusahaanController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('me')
  @AllowRoles(Role.PERUSAHAAN)
  async me(@Identity() id: InternalIdentity) {
    const employer = await this.prisma.employerUser.findUnique({
      where: { id: id.sub },
      select: { id: true, email: true, fullName: true, company: true },
    });
    if (!employer) throw new NotFoundException('Akun perusahaan tidak ditemukan');
    return employer;
  }

  /** companyId diambil dari token, bukan dari body/param. */
  @Put('me')
  @AllowRoles(Role.PERUSAHAAN)
  async updateMe(@Identity() id: InternalIdentity, @Body() dto: UpdateCompanyDto) {
    return this.prisma.company.update({ where: { id: id.companyId! }, data: dto });
  }

  @Get(':companyId')
  @AllowRoles(SERVICE_ROLE, Role.PENCARI, Role.PERUSAHAAN)
  async byId(@Param('companyId', ParseUUIDPipe) companyId: string) {
    const c = await this.prisma.company.findUnique({ where: { id: companyId } });
    if (!c) throw new NotFoundException('Perusahaan tidak ditemukan');
    return c;
  }
}
