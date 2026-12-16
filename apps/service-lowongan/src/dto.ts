import { Type } from 'class-transformer';
import {
  ArrayMaxSize, IsArray, IsDateString, IsEmail, IsEnum, IsInt, IsOptional, IsString, IsUUID,
  Max, MaxLength, Min, MinLength, ValidateNested,
} from 'class-validator';

export class RegisterCompanyDto {
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
  @IsString() @MinLength(2) @MaxLength(150) fullName: string;
  @IsString() @MinLength(2) @MaxLength(150) companyName: string;
  @IsOptional() @IsString() @MaxLength(100) industry?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
}

export class VerifyCredentialsDto {
  @IsEmail() email: string;
  @IsString() password: string;
}

export class UpdateCompanyDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(150) name?: string;
  @IsOptional() @IsString() @MaxLength(100) industry?: string;
  @IsOptional() @IsString() @MaxLength(5000) description?: string;
  @IsOptional() @IsString() @MaxLength(100) city?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsString() @MaxLength(255) website?: string;
}

export enum EmploymentTypeDto { FULL_TIME = 'FULL_TIME', PART_TIME = 'PART_TIME', CONTRACT = 'CONTRACT', INTERNSHIP = 'INTERNSHIP', FREELANCE = 'FREELANCE' }
export enum VacancyStatusDto { DRAFT = 'DRAFT', OPEN = 'OPEN', CLOSED = 'CLOSED' }
export enum RequirementTypeDto { SKILL = 'SKILL', EDUCATION = 'EDUCATION', EXPERIENCE = 'EXPERIENCE', OTHER = 'OTHER' }

export class RequirementDto {
  @IsOptional() @IsEnum(RequirementTypeDto) type?: RequirementTypeDto;
  @IsString() @MinLength(2) @MaxLength(500) description: string;
}

export class CreateVacancyDto {
  @IsString() @MinLength(3) @MaxLength(150) title: string;
  @IsString() @MinLength(10) @MaxLength(10000) description: string;
  @IsString() @MaxLength(150) location: string;
  @IsEnum(EmploymentTypeDto) employmentType: EmploymentTypeDto;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMax?: number;
  @IsOptional() @IsEnum(VacancyStatusDto) status?: VacancyStatusDto;
  @IsOptional() @IsDateString() deadline?: string;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => RequirementDto)
  requirements?: RequirementDto[];
}

export class UpdateVacancyDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(150) title?: string;
  @IsOptional() @IsString() @MinLength(10) @MaxLength(10000) description?: string;
  @IsOptional() @IsString() @MaxLength(150) location?: string;
  @IsOptional() @IsEnum(EmploymentTypeDto) employmentType?: EmploymentTypeDto;
  @IsOptional() @IsUUID() categoryId?: string | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMin?: number | null;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) salaryMax?: number | null;
  @IsOptional() @IsEnum(VacancyStatusDto) status?: VacancyStatusDto;
  @IsOptional() @IsDateString() deadline?: string | null;
  @IsOptional() @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => RequirementDto)
  requirements?: RequirementDto[];
}

export class ListVacancyQuery {
  @IsOptional() @IsString() @MaxLength(100) q?: string;
  @IsOptional() @IsString() @MaxLength(120) kategori?: string;
  @IsOptional() @IsString() @MaxLength(100) lokasi?: string;
  @IsOptional() @IsEnum(EmploymentTypeDto) tipe?: EmploymentTypeDto;
  @IsOptional() @IsUUID() companyId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
}
