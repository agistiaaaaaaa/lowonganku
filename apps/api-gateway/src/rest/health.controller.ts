import { Controller, Get } from '@nestjs/common';
import { Public } from '../auth/decorators';
import { ServiceName, ServicesClient } from '../services.client';

@Controller({ path: 'health', version: '1' })
export class HealthController {
  constructor(private readonly services: ServicesClient) {}

  /** Agregasi status semua service. */
  @Public() @Get()
  async health() {
    const names: ServiceName[] = ['service-pencari', 'service-lowongan', 'service-lamaran'];
    const results = await Promise.all(
      names.map(async (n) => {
        const started = Date.now();
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 2000);
          const r = await fetch(new URL('/health', this.services.baseUrl(n)), { signal: ctrl.signal });
          clearTimeout(t);
          const body: any = await r.json();
          return { service: n, status: r.ok ? 'up' : 'down', database: body.database, latencyMs: Date.now() - started };
        } catch {
          return { service: n, status: 'down', latencyMs: Date.now() - started };
        }
      }),
    );
    return { gateway: 'up', status: results.every((r) => r.status === 'up') ? 'ok' : 'degraded', services: results };
  }
}
