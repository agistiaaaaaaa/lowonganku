import { BadRequestException, ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { ApplicationStatus, Role, canTransition } from '@lowonganku/common';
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
