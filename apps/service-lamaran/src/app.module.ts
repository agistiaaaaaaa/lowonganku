import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { HealthController } from './health.controller';
import { LamaranController } from './lamaran.controller';
import { LamaranService } from './lamaran.service';
import { UpstreamClient } from './upstream.client';
import { internalAuthProvider } from './internal-auth.provider';

@Module({
  controllers: [HealthController, LamaranController],
  providers: [PrismaService, LamaranService, UpstreamClient, internalAuthProvider],
})
export class AppModule {}
