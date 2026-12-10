import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
// Prisma client di-generate ke folder milik service ini sendiri (bukan shared client).
import { PrismaClient } from '../generated/prisma';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
