import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';
import { AuthService } from './auth/auth.service';
import { LoginLimiter } from './auth/login-limiter';
import { rootFieldLimit } from './graphql/root-field-limit';
import { ServicesClient } from './services.client';
import { AuthController } from './rest/auth.controller';
import { PencariController } from './rest/pencari.controller';
import { PerusahaanController } from './rest/perusahaan.controller';
import { LowonganV1Controller, LowonganV2Controller } from './rest/lowongan.controller';
import { LamaranController } from './rest/lamaran.controller';
import { HealthController } from './rest/health.controller';
import { LamaranResolver, LowonganResolver, PencariResolver } from './graphql/resolvers';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET wajib diisi (minimal 32 karakter)');
}

@Module({
  imports: [
    JwtModule.register({
      secret: jwtSecret,
      signOptions: { algorithm: 'HS256', expiresIn: (process.env.JWT_EXPIRES_IN ?? '1h') as any, issuer: 'lowonganku-gateway' },
      verifyOptions: { algorithms: ['HS256'], issuer: 'lowonganku-gateway' },
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      path: '/graphql',
      autoSchemaFile: true,
      sortSchema: true,
      introspection: true,
      playground: false,
      validationRules: [rootFieldLimit],
      context: ({ req }: { req: unknown }) => ({ req }),
      formatError: (err) => ({
        message: err.message,
        path: err.path,
        extensions: {
          code: err.extensions?.code,
          status: (err.extensions?.originalError as any)?.statusCode ?? (err.extensions as any)?.status,
        },
      }),
    }),
  ],
  controllers: [
    AuthController, PencariController, PerusahaanController,
    LowonganV1Controller, LowonganV2Controller, LamaranController, HealthController,
  ],
  providers: [
    ServicesClient,
    AuthService,
    LoginLimiter,
    LowonganResolver, PencariResolver, LamaranResolver,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
