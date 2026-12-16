import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsBoolean, IsDateString, IsEmail, IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUUID, IsUrl,
  Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested,
} from 'class-validator';
import { ApplicationStatus } from '@lowonganku/common';

/** Buang spasi di awal/akhir SEBELUM validasi, agar "   " tidak lolos MinLength. */
const Trim = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
/** Boleh tidak dikirim, tetapi tidak boleh null (kolom wajib di database). Field lain memakai IsOptional: null = kosongkan. */
const OptionalNotNull = () => ValidateIf((_, value) => value !== undefined);
/** Batas kolom INT MySQL. */
const MAX_SALARY = 2_000_000_000;

// ---------- Auth ----------
export class LoginDto {
  @IsEmail() email: string;
  @IsString() @MinLength(1) @MaxLength(72) password: string;
}
export class RegisterPencariDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8, { message: 'password minimal 8 karakter' }) @MaxLength(72) password: string;
  @Trim() @IsString() @MinLength(2) @MaxLength(150) fullName: string;
}
export class RegisterPerusahaanDto extends RegisterPencariDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(150) companyName: string;
  @IsOptional() @IsString() @MaxLength(100) industry?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
}

// ---------- Pencari ----------
export class UpdateProfilDto {
  @OptionalNotNull() @Trim() @IsString() @MinLength(2) @MaxLength(150) fullName?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsDateString() birthDate?: string;
  @IsOptional() @IsString() @MaxLength(2000) summary?: string;
}
export class PendidikanDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(150) institution: string;
  @IsEnum(['SMA', 'SMK', 'D3', 'D4', 'S1', 'S2', 'S3']) level: string;
  @IsOptional() @IsString() @MaxLength(150) major?: string;
  @Type(() => Number) @IsInt() @Min(1950) @Max(2100) startYear: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1950) @Max(2100) endYear?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(4) gpa?: number;
}
export class KeahlianDto {
  @Trim() @IsString() @MinLength(1) @MaxLength(100) name: string;
  @OptionalNotNull() @IsEnum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']) level?: string;
}
export class ResumeDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(150) title: string;
  @IsUrl({ require_tld: false, require_protocol: true, protocols: ['http', 'https'] }) @MaxLength(500) fileUrl: string;
  @OptionalNotNull() @IsBoolean() isPrimary?: boolean;
}

/** Field teks pada multipart/form-data; berkas PDF dibaca terpisah oleh FileInterceptor. */
export class UploadResumeDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(150) title: string;
  @OptionalNotNull() @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value)) @IsBoolean() isPrimary?: boolean;
}

// ---------- Perusahaan & Lowongan ----------
export class UpdatePerusahaanDto {
  @OptionalNotNull() @Trim() @IsString() @MinLength(2) @MaxLength(150) name?: string;
  @IsOptional() @IsString() @MaxLength(100) industry?: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsString() @MaxLength(255) website?: string;
}
const EMPLOYMENT = ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE'];
export class PersyaratanDto {
  @OptionalNotNull() @IsEnum(['SKILL', 'EDUCATION', 'EXPERIENCE', 'OTHER']) type?: string;
  @Trim() @IsString() @MinLength(2) @MaxLength(500) description: string;
}
export class CreateLowonganDto {
  @Trim() @IsString() @MinLength(3) @MaxLength(150) title: string;
  @Trim() @IsString() @MinLength(10) @MaxLength(10000) description: string;
  @Trim() @IsString() @MinLength(2) @MaxLength(150) location: string;
  @IsEnum(EMPLOYMENT) employmentType: string;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_SALARY) salaryMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_SALARY) salaryMax?: number;
  @OptionalNotNull() @IsEnum(['DRAFT', 'OPEN', 'CLOSED']) status?: string;
  @IsOptional() @IsDateString() deadline?: string;
  @OptionalNotNull() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => PersyaratanDto)
  requirements?: PersyaratanDto[];
}
export class UpdateLowonganDto {
  @OptionalNotNull() @Trim() @IsString() @MinLength(3) @MaxLength(150) title?: string;
  @OptionalNotNull() @Trim() @IsString() @MinLength(10) @MaxLength(10000) description?: string;
  @OptionalNotNull() @Trim() @IsString() @MinLength(2) @MaxLength(150) location?: string;
  @OptionalNotNull() @IsEnum(EMPLOYMENT) employmentType?: string;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_SALARY) salaryMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(MAX_SALARY) salaryMax?: number;
  @OptionalNotNull() @IsEnum(['DRAFT', 'OPEN', 'CLOSED']) status?: string;
  @IsOptional() @IsDateString() deadline?: string;
  @OptionalNotNull() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => PersyaratanDto)
  requirements?: PersyaratanDto[];
}
export class LowonganQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() @MaxLength(120) kategori?: string;
  @IsOptional() @IsString() @MaxLength(100) lokasi?: string;
  @IsOptional() @IsEnum(EMPLOYMENT) tipe?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}

// ---------- Lamaran ----------
/** Sengaja tidak ada seekerId: identitas pelamar diambil dari JWT. */
export class CreateLamaranDto {
  @IsUUID() vacancyId: string;
  @IsOptional() @IsUUID() resumeId?: string;
  @IsOptional() @IsString() @MaxLength(5000) coverLetter?: string;
}
export class UpdateStatusDto {
  @IsEnum(ApplicationStatus) status: ApplicationStatus;
  @IsOptional() @IsString() @MaxLength(500) note?: string;
}
export class LamaranQuery {
  @IsOptional() @IsUUID() vacancyId?: string;
  @OptionalNotNull() @IsEnum(ApplicationStatus) status?: ApplicationStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
