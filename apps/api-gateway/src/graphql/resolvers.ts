import { Args, ArgsType, Field, ID, Int, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { Role } from '@lowonganku/common';
import { CurrentUser, Public, Roles } from '../auth/decorators';
import { AuthUser } from '../auth/auth.types';
import { ServicesClient } from '../services.client';
import { Lamaran, Lowongan, LowonganPage, PencariProfil, Perusahaan } from './models';

@ArgsType()
class LowonganArgs {
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(100) q?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(120) kategori?: string;
  @Field({ nullable: true }) @IsOptional() @IsString() @MaxLength(100) lokasi?: string;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) page?: number;
  @Field(() => Int, { nullable: true }) @IsOptional() @IsInt() @Min(1) @Max(100) limit?: number;
}

/** Semua resolver hanya memanggil API internal service, tidak pernah mengakses database. */
@Resolver(() => Lowongan)
export class LowonganResolver {
  constructor(private readonly services: ServicesClient) {}

  @Public()
  @Query(() => LowonganPage, { description: 'Daftar lowongan (service-lowongan)' })
  lowonganList(@Args() args: LowonganArgs) {
    return this.services.call('service-lowongan', '/lowongan', 'SERVICE', { query: { ...args } as any });
  }

  @Public()
  @Query(() => Lowongan, { description: 'Detail lowongan (service-lowongan)' })
  async lowongan(@Args('id', { type: () => ID }) id: string, @CurrentUser() u?: AuthUser) {
    assertUuid(id);
    const v = await this.services.call<any>('service-lowongan', `/lowongan/${id}`, 'SERVICE');
    const isOwner = u?.role === Role.PERUSAHAAN && u.companyId === v.companyId;
    if (v.deletedAt || (v.status !== 'OPEN' && !isOwner)) throw new NotFoundException('Lowongan tidak ditemukan');
    return v;
  }

  @ResolveField(() => Perusahaan)
  perusahaan(@Parent() v: any) {
    return this.services.call('service-lowongan', `/perusahaan/${v.companyId}`, 'SERVICE');
  }
}

@Resolver(() => PencariProfil)
export class PencariResolver {
  constructor(private readonly services: ServicesClient) {}

  /**
   * PENCARI: tanpa argumen -> profil sendiri (id dari JWT).
   * PERUSAHAAN: wajib id, dan pencari tsb harus pernah melamar ke perusahaan ini.
   */
  @Roles(Role.PENCARI, Role.PERUSAHAAN)
  @Query(() => PencariProfil, { description: 'Profil pencari (service-pencari)' })
  async profilPencari(@CurrentUser() u: AuthUser, @Args('id', { type: () => ID, nullable: true }) id?: string) {
    if (u.role === Role.PENCARI) {
      if (id && id !== u.sub) throw new ForbiddenException('Pencari hanya dapat melihat profilnya sendiri');
      return this.services.call('service-pencari', '/pencari/me', u);
    }
    if (!id) throw new ForbiddenException('Argumen id wajib untuk role PERUSAHAAN');
    assertUuid(id);
    const rel = await this.services.call<{ related: boolean }>('service-lamaran', `/lamaran/relasi/${id}`, u);
    if (!rel.related) throw new ForbiddenException('Pencari ini tidak melamar ke lowongan perusahaan Anda');
    return this.services.call('service-pencari', `/pencari/${id}`, u);
  }
}

@Resolver(() => Lamaran)
export class LamaranResolver {
  constructor(private readonly services: ServicesClient) {}

  /**
   * Detail lamaran lengkap: menggabungkan 3 service.
   * Otorisasi dilakukan service-lamaran terhadap identitas user; field pencari/lowongan
   * hanya di-resolve setelah lamaran induk lolos otorisasi.
   */
  @Roles(Role.PENCARI, Role.PERUSAHAAN)
  @Query(() => Lamaran, { description: 'Detail lamaran lengkap (service-lamaran + service-pencari + service-lowongan)' })
  lamaranLengkap(@CurrentUser() u: AuthUser, @Args('id', { type: () => ID }) id: string) {
    assertUuid(id);
    return this.services.call('service-lamaran', `/lamaran/${id}`, u);
  }

  @ResolveField(() => PencariProfil)
  pencari(@Parent() app: any) {
    return this.services.call('service-pencari', `/pencari/${app.seekerId}`, 'SERVICE');
  }

  @ResolveField(() => Lowongan)
  lowongan(@Parent() app: any) {
    return this.services.call('service-lowongan', `/lowongan/${app.vacancyId}`, 'SERVICE');
  }
}

function assertUuid(id: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new NotFoundException('ID tidak valid');
  }
}
