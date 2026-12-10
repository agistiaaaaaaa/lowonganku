import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { AuthService } from '../auth/auth.service';
import { CurrentUser, Public } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { LoginDto, RegisterPencariDto, RegisterPerusahaanDto } from './dto';

@Controller({ version: '1' })
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Post('pencari/register')
  registerPencari(@Body() dto: RegisterPencariDto) {
    return this.auth.registerPencari(dto);
  }

  @Public() @Post('pencari/login') @HttpCode(200)
  loginPencari(@Body() dto: LoginDto) {
    return this.auth.loginPencari(dto);
  }

  @Public() @Post('perusahaan/register')
  registerPerusahaan(@Body() dto: RegisterPerusahaanDto) {
    return this.auth.registerPerusahaan(dto);
  }

  @Public() @Post('perusahaan/login') @HttpCode(200)
  loginPerusahaan(@Body() dto: LoginDto) {
    return this.auth.loginPerusahaan(dto);
  }

  /** Identitas dari token yang sedang dipakai. */
  @Get('auth/me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
