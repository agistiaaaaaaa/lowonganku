import { Controller, Get } from '@nestjs/common';
import { SkipInternalAuth } from '@lowonganku/common';
import { PrismaService } from './prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @SkipInternalAuth()
  async health() {
    const rows = await this.prisma.$queryRaw<{ db: string }[]>`SELECT DATABASE() AS db`;
    return { service: 'service-lowongan', status: 'ok', database: rows[0]?.db };
  }
}
