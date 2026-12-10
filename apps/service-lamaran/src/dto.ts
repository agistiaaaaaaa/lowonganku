import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { ApplicationStatus } from '@lowonganku/common';

/** Tidak ada seekerId di sini: identitas pelamar SELALU diambil dari token. */
export class CreateApplicationDto {
  @IsUUID() vacancyId: string;
  @IsOptional() @IsUUID() resumeId?: string;
  @IsOptional() @IsString() @MaxLength(5000) coverLetter?: string;
}

export class UpdateStatusDto {
  @IsEnum(ApplicationStatus) status: ApplicationStatus;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}

export class ListApplicationQuery {
  @IsOptional() @IsUUID() vacancyId?: string;
  @IsOptional() @IsEnum(ApplicationStatus) status?: ApplicationStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
