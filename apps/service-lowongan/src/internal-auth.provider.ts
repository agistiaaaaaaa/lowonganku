import { APP_GUARD, Reflector } from '@nestjs/core';
import { InternalAuthGuard } from '@lowonganku/common';

export const SERVICE_NAME = 'service-lowongan';

export const internalAuthProvider = {
  provide: APP_GUARD,
  inject: [Reflector],
  useFactory: (reflector: Reflector) => {
    const secret = process.env.INTERNAL_JWT_SECRET;
    if (!secret) throw new Error('INTERNAL_JWT_SECRET wajib diisi');
    return new InternalAuthGuard(reflector, SERVICE_NAME, secret);
  },
};
