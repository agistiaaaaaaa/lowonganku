import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { HealthController } from './health.controller';
import { AuthController } from './auth.controller';
import { PerusahaanController } from './perusahaan.controller';
import { LowonganController } from './lowongan.controller';
import { internalAuthProvider } from './internal-auth.provider';

@Module({
  controllers: [HealthController, AuthController, PerusahaanController, LowonganController],
  providers: [PrismaService, internalAuthProvider],
})
export class AppModule {}
