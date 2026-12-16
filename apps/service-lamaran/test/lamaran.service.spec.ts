import { BadRequestException, ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { ApplicationStatus, Role, canTransition, isDeadlinePassed } from '@lowonganku/common';
import { LamaranService } from '../src/lamaran.service';

const seeker = { sub: 'seeker-1', role: Role.PENCARI, caller: 'api-gateway' } as const;
const company = { sub: 'emp-1', role: Role.PERUSAHAAN, companyId: 'company-1', caller: 'api-gateway' } as const;
const app = {
  id: 'app-1', seekerId: 'seeker-1', vacancyId: 'vac-1', companyId: 'company-1', resumeId: null, coverLetter: null,
  status: 'PENDING', appliedAt: new Date(), updatedAt: new Date(), histories: [],
};

function build(overrides: { upstream?: any; findUnique?: any } = {}) {
  const prisma: any = { application: { findUnique: jest.fn().mockResolvedValue(overrides.findUnique ?? app) } };
  const upstream: any = overrides.upstream ?? { getSeeker: jest.fn(), getVacancy: jest.fn() };
  return { svc: new LamaranService(prisma, upstream), prisma, upstream };
}

describe('Transisi status lamaran', () => {
  it.each([
    ['PENDING', 'REVIEWED', true], ['PENDING', 'REJECTED', true], ['PENDING', 'ACCEPTED', false],
    ['REVIEWED', 'ACCEPTED', true], ['REVIEWED', 'REJECTED', true], ['REVIEWED', 'PENDING', false],
    ['ACCEPTED', 'REJECTED', false], ['REJECTED', 'ACCEPTED', false],
  ])('%s -> %s = %s', (from, to, ok) => {
    expect(canTransition(from as ApplicationStatus, to as ApplicationStatus)).toBe(ok);
  });
});

describe('LamaranService otorisasi', () => {
  it('pemilik lamaran boleh membaca', async () => {
    await expect(build().svc.getAuthorized(seeker as any, 'app-1')).resolves.toBeDefined();
  });
  it('pencari lain ditolak', async () => {
    await expect(build().svc.getAuthorized({ ...seeker, sub: 'other' } as any, 'app-1')).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('perusahaan lain ditolak', async () => {
    await expect(build().svc.getAuthorized({ ...company, companyId: 'x' } as any, 'app-1')).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('pencari tidak boleh mengubah status', async () => {
    await expect(build().svc.updateStatus(seeker as any, 'app-1', { status: ApplicationStatus.REVIEWED })).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('transisi ilegal ditolak 400', async () => {
    await expect(build().svc.updateStatus(company as any, 'app-1', { status: ApplicationStatus.ACCEPTED })).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('LamaranService komposisi', () => {
  it('menggabungkan data 3 sumber', async () => {
    const upstream = {
      getSeeker: jest.fn().mockResolvedValue({ id: 'seeker-1', fullName: 'Budi', email: 'b@x.id', educations: [], skills: [], resumes: [] }),
      getVacancy: jest.fn().mockResolvedValue({ id: 'vac-1', title: 'Frontend', location: 'Mataram', employmentType: 'FULL_TIME', status: 'OPEN', salaryMin: null, salaryMax: null, companyId: 'company-1', company: { id: 'company-1', name: 'PT Contoh' } }),
    };
    const r = await build({ upstream }).svc.composite(company as any, 'app-1');
    expect(r.application.status).toBe('PENDING');
    expect(r.seeker.name).toBe('Budi');
    expect(r.job.company).toBe('PT Contoh');
  });
  it('salah satu service gagal -> 503, tanpa data dummy', async () => {
    const upstream = {
      getSeeker: jest.fn().mockRejectedValue(new ServiceUnavailableException({ service: 'service-pencari', message: 'down' })),
      getVacancy: jest.fn().mockResolvedValue({}),
    };
    await expect(build({ upstream }).svc.composite(company as any, 'app-1')).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});

describe('LamaranService kirim lamaran', () => {
  const ymd = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
  function setup(opts: { deadline?: string | null; resumes?: { id: string }[] } = {}) {
    const upstream = {
      getVacancy: jest.fn().mockResolvedValue({ id: 'vac-1', status: 'OPEN', companyId: 'company-1', deadline: opts.deadline ?? null }),
      getSeeker: jest.fn().mockResolvedValue({ id: 'seeker-1', resumes: opts.resumes ?? [] }),
    };
    const prisma: any = { application: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue(app) } };
    return { svc: new LamaranService(prisma, upstream as any), prisma, upstream };
  }

  it('lowongan lewat batas ditolak 400', async () => {
    const { svc, prisma } = setup({ deadline: ymd(-3) });
    await expect(svc.create(seeker as any, { vacancyId: 'vac-1' })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.application.create).not.toHaveBeenCalled();
  });
  it('lowongan sebelum batas diterima', async () => {
    await expect(setup({ deadline: ymd(3) }).svc.create(seeker as any, { vacancyId: 'vac-1' })).resolves.toBeDefined();
  });
  it('CV yang bukan milik pelamar ditolak 400', async () => {
    const { svc, prisma } = setup({ resumes: [{ id: 'cv-saya' }] });
    await expect(svc.create(seeker as any, { vacancyId: 'vac-1', resumeId: 'cv-orang-lain' })).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.application.create).not.toHaveBeenCalled();
  });
  it('CV milik sendiri diterima', async () => {
    await expect(setup({ resumes: [{ id: 'cv-saya' }] }).svc.create(seeker as any, { vacancyId: 'vac-1', resumeId: 'cv-saya' })).resolves.toBeDefined();
  });
});

describe('Batas lamaran memakai hari WITA', () => {
  it('masih diterima sampai akhir hari batas di NTB (UTC+8)', () => {
    expect(isDeadlinePassed('2026-12-16T00:00:00.000Z', new Date('2026-12-16T15:59:00Z'))).toBe(false); // 23.59 WITA
    expect(isDeadlinePassed('2026-12-16T00:00:00.000Z', new Date('2026-12-16T16:01:00Z'))).toBe(true); // 00.01 WITA esoknya
    expect(isDeadlinePassed(null)).toBe(false);
  });
});
