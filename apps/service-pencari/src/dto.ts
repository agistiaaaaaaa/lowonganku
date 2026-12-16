import { Type } from 'class-transformer';
import {
  IsBase64, IsDateString, IsEmail, IsEnum, IsInt, IsNumber, IsOptional, IsString, IsUrl, IsBoolean,
  Max, MaxLength, Min, MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
  @IsString() @MinLength(2) @MaxLength(150) fullName: string;
}

export class VerifyCredentialsDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(150) fullName?: string;
  @IsOptional() @IsString() @MaxLength(30) phone?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsDateString() birthDate?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) summary?: string;
}

export enum EducationLevelDto { SMA = 'SMA', SMK = 'SMK', D3 = 'D3', D4 = 'D4', S1 = 'S1', S2 = 'S2', S3 = 'S3' }
export enum SkillLevelDto { BEGINNER = 'BEGINNER', INTERMEDIATE = 'INTERMEDIATE', ADVANCED = 'ADVANCED', EXPERT = 'EXPERT' }

export class EducationDto {
  @IsString() @MaxLength(150) institution: string;
  @IsEnum(EducationLevelDto) level: EducationLevelDto;
  @IsOptional() @IsString() @MaxLength(150) major?: string | null;
  @Type(() => Number) @IsInt() @Min(1950) @Max(2100) startYear: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1950) @Max(2100) endYear?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(4) gpa?: number | null;
}

export class SkillDto {
  @IsString() @MinLength(1) @MaxLength(100) name: string;
  @IsOptional() @IsEnum(SkillLevelDto) level?: SkillLevelDto;
}

export class ResumeDto {
  @IsString() @MaxLength(150) title: string;
  @IsUrl({ require_tld: false }) @MaxLength(500) fileUrl: string;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
}

export class UploadResumeDto {
  @IsString() @MinLength(2) @MaxLength(150) title: string;
  @IsString() @MinLength(1) @MaxLength(200) fileName: string;
  @IsOptional() @IsBoolean() isPrimary?: boolean;
  /** Isi PDF (base64). */
  @IsBase64() data: string;
}
