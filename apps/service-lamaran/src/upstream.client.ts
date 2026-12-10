import { BadGatewayException, Injectable } from '@nestjs/common';
import { ZodTypeAny, z } from 'zod';
import { SERVICE_ROLE, callService, signInternalToken } from '@lowonganku/common';
import { SERVICE_NAME } from './internal-auth.provider';
import { Seeker, SeekerSchema, Vacancy, VacancySchema } from './upstream.schemas';

/** Klien HTTP service-lamaran ke service-pencari dan service-lowongan (identitas SERVICE). */
@Injectable()
export class UpstreamClient {
  private readonly pencariUrl = process.env.PENCARI_URL ?? 'http://localhost:3001';
  private readonly lowonganUrl = process.env.LOWONGAN_URL ?? 'http://localhost:3002';
  private readonly timeoutMs = Number(process.env.UPSTREAM_TIMEOUT_MS ?? 3000);
  private readonly secret = process.env.INTERNAL_JWT_SECRET!;

  private token(audience: string) {
    return signInternalToken({ sub: SERVICE_NAME, role: SERVICE_ROLE, caller: SERVICE_NAME }, audience, this.secret);
  }

  private parse<S extends ZodTypeAny>(schema: S, data: unknown, service: string): z.output<S> {
    const r = schema.safeParse(data);
    if (!r.success) {
      throw new BadGatewayException({ statusCode: 502, message: `Respons ${service} tidak sesuai kontrak`, service });
    }
    return r.data;
  }

  async getSeeker(seekerId: string): Promise<Seeker> {
    const data = await callService(this.pencariUrl, `/pencari/${seekerId}`, {
      token: this.token('service-pencari'), timeoutMs: this.timeoutMs, serviceName: 'service-pencari',
    });
    return this.parse(SeekerSchema, data, 'service-pencari');
  }

  async getVacancy(vacancyId: string): Promise<Vacancy> {
    const data = await callService(this.lowonganUrl, `/lowongan/${vacancyId}`, {
      token: this.token('service-lowongan'), timeoutMs: this.timeoutMs, serviceName: 'service-lowongan',
    });
    return this.parse(VacancySchema, data, 'service-lowongan');
  }
}
