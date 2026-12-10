import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AllowRoles, Role, SERVICE_ROLE } from '@lowonganku/common';
import { PrismaService } from './prisma.service';
import { RegisterDto, VerifyCredentialsDto } from './dto';

/** Hanya dapat dipanggil oleh API Gateway (role SERVICE). JWT publik diterbitkan Gateway. */
@Controller('auth')
@AllowRoles(SERVICE_ROLE)
export class AuthController {
  constructor(private readonly prisma: PrismaService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        role: Role.PENCARI,
        profile: { create: { fullName: dto.fullName } },
      },
      include: { profile: true },
    });
    return { id: user.id, email: user.email, fullName: user.profile!.fullName, role: Role.PENCARI };
  }

  @Post('verify')
  @HttpCode(200)
  async verify(@Body() dto: VerifyCredentialsDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { profile: true },
    });
    // Selalu jalankan bcrypt.compare agar waktu respons tidak membocorkan keberadaan email.
    const hash = user?.passwordHash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva';
    const ok = await bcrypt.compare(dto.password, hash);
    if (!user || !ok) throw new UnauthorizedException('Email atau password salah');
    return { id: user.id, email: user.email, fullName: user.profile?.fullName, role: Role.PENCARI };
  }
}
