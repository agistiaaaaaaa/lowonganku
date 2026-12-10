import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { HealthController } from './health.controller';
import { AuthController } from './auth.controller';
import { PencariController } from './pencari.controller';
import { internalAuthProvider } from './internal-auth.provider';

@Module({
  controllers: [HealthController, AuthController, PencariController],
  providers: [PrismaService, internalAuthProvider],
})
export class AppModule {}
