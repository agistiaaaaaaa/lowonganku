import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AllExceptionsFilter, LoggingInterceptor } from '@lowonganku/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // PDF CV (maks. 5 MB) dikirim Gateway sebagai base64, sekitar 4/3 ukuran aslinya.
  app.useBodyParser('json', { limit: '8mb' });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.enableShutdownHooks();
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, process.env.HOST ?? '0.0.0.0');
  Logger.log(`service-pencari berjalan di port ${port}`, 'Bootstrap');
}
bootstrap();
