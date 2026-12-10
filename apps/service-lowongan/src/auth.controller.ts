import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AllowRoles, Role, SERVICE_ROLE } from '@lowonganku/common';
import { PrismaService } from './prisma.service';
import { RegisterCompanyDto, VerifyCredentialsDto } from './dto';

/** Hanya dapat dipanggil oleh API Gateway (role SERVICE). JWT publik diterbitkan Gateway. */
@Controller('auth')
@AllowRoles(SERVICE_ROLE)
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('register')
  async register(@Body() dto: RegisterCompanyDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const employer = await this.prisma.employerUser.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName,
        company: { create: { name: dto.companyName, industry: dto.industry, city: dto.city } },
      },
      include: { company: true },
    });
    return {
      id: employer.id, email: employer.email, fullName: employer.fullName,
      companyId: employer.companyId, companyName: employer.company.name, role: Role.PERUSAHAAN,
    };
  }

  @Post('verify')
  @HttpCode(200)
  async verify(@Body() dto: VerifyCredentialsDto) {
    const employer = await this.prisma.employerUser.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { company: true },
    });
    const hash = employer?.passwordHash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva';
    const ok = await bcrypt.compare(dto.password, hash);
    if (!employer || !ok) throw new UnauthorizedException('Email atau password salah');
    return {
      id: employer.id, email: employer.email, fullName: employer.fullName,
      companyId: employer.companyId, companyName: employer.company.name, role: Role.PERUSAHAAN,
    };
  }
}
