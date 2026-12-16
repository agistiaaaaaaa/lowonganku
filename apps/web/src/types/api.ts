/**
 * Tipe respons API Gateway. Disusun dari implementasi backend aktual
 * (apps/api-gateway, apps/service-*) dan diverifikasi terhadap respons nyata.
 */

export type Role = 'PENCARI' | 'PERUSAHAAN';
export type ApplicationStatus = 'PENDING' | 'REVIEWED' | 'ACCEPTED' | 'REJECTED';
export type EmploymentType = 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP' | 'FREELANCE';
export type VacancyStatus = 'DRAFT' | 'OPEN' | 'CLOSED';
export type RequirementType = 'SKILL' | 'EDUCATION' | 'EXPERIENCE' | 'OTHER';
export type EducationLevel = 'SMA' | 'SMK' | 'D3' | 'D4' | 'S1' | 'S2' | 'S3';
export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

// ---------- Auth ----------
export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  role: Role;
  companyId?: string;
  companyName?: string;
}

/** POST /api/v1/{pencari,perusahaan}/{register,login} */
export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: string;
  user: AuthUser;
}

/** GET /api/v1/auth/me: isi JWT yang sudah divalidasi Gateway */
export interface MeResponse {
  sub: string;
  email: string;
  role: Role;
  name?: string;
  companyId?: string;
}

// ---------- Kategori ----------
export interface Category {
  id: string;
  name: string;
  slug: string;
}

// ---------- Lowongan ----------
export interface Requirement {
  id: string;
  vacancyId: string;
  type: RequirementType;
  description: string;
}

/** GET /api/v1/lowongan/:id, GET /api/v1/lowongan/saya, POST/PUT /api/v1/lowongan */
export interface Vacancy {
  id: string;
  companyId: string;
  categoryId: string | null;
  title: string;
  description: string;
  location: string;
  employmentType: EmploymentType;
  salaryMin: number | null;
  salaryMax: number | null;
  status: VacancyStatus;
  deadline: string | null;
  createdAt: string;
  updatedAt: string;
  company: { id: string; name: string; city: string | null; industry: string | null; website: string | null };
  category: Category | null;
  requirements: Requirement[];
}

/** Item GET /api/v2/lowongan (kontrak v2) */
export interface VacancyV2Item {
  id: string;
  title: string;
  company: { id: string; name: string; city: string | null };
  location: string;
  employmentType: EmploymentType;
  salary: { min: number | null; max: number | null; currency: 'IDR' } | null;
  category: { name: string; slug: string } | null;
  status: VacancyStatus;
  deadline: string | null;
  createdAt: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface VacancyV2List {
  data: VacancyV2Item[];
  meta: PageMeta;
}

export interface VacancyQuery {
  q?: string;
  kategori?: string;
  lokasi?: string;
  tipe?: EmploymentType;
  page?: number;
  limit?: number;
}

// ---------- Pencari ----------
export interface Education {
  id: string;
  profileId: string;
  institution: string;
  level: EducationLevel;
  major: string | null;
  startYear: number;
  endYear: number | null;
  gpa: number | null;
}

export interface Skill {
  id: string;
  profileId: string;
  name: string;
  level: SkillLevel;
}

export interface Resume {
  id: string;
  profileId: string;
  title: string;
  /** Tautan luar, atau path Gateway (wajib token) jika CV diunggah. */
  fileUrl: string;
  fileName?: string | null;
  fileSize?: number | null;
  isPrimary: boolean;
  uploadedAt: string;
}

/** GET/PUT /api/v1/pencari/profil, GET /api/v1/pencari/:id */
export interface SeekerProfile {
  id: string;
  profileId: string;
  email: string;
  fullName: string;
  phone: string | null;
  city: string | null;
  address: string | null;
  birthDate: string | null;
  summary: string | null;
  educations: Education[];
  skills: Skill[];
  resumes: Resume[];
  updatedAt: string;
}

// ---------- Perusahaan ----------
export interface Company {
  id: string;
  name: string;
  industry: string | null;
  description: string | null;
  city: string | null;
  address: string | null;
  website: string | null;
  createdAt: string;
  updatedAt: string;
}

/** GET /api/v1/perusahaan/profil */
export interface EmployerProfile {
  id: string;
  email: string;
  fullName: string;
  company: Company;
}

// ---------- Lamaran ----------
export interface StatusHistory {
  id: string;
  applicationId: string;
  fromStatus: ApplicationStatus | null;
  toStatus: ApplicationStatus;
  note: string | null;
  changedById: string;
  changedByRole: string;
  changedAt: string;
}

/** Item GET /api/v1/lamaran (HANYA berisi ID referensi, tanpa judul/nama) */
export interface Application {
  id: string;
  seekerId: string;
  vacancyId: string;
  companyId: string;
  resumeId: string | null;
  coverLetter: string | null;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  histories?: StatusHistory[];
}

export interface ApplicationList {
  items: Application[];
  total: number;
  page: number;
  limit: number;
}

export interface ApplicationQuery {
  vacancyId?: string;
  status?: ApplicationStatus;
  page?: number;
  limit?: number;
}

/** GET /api/v1/lamaran/:id/lengkap: komposisi 3 service */
export interface ApplicationComposite {
  application: {
    id: string;
    status: ApplicationStatus;
    coverLetter: string | null;
    resumeId: string | null;
    appliedAt: string;
    updatedAt: string;
    histories: StatusHistory[];
  };
  seeker: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    city: string | null;
    summary: string | null;
    educations: Education[];
    skills: Skill[];
    resume: Resume | null;
  };
  job: {
    id: string;
    title: string;
    location: string;
    employmentType: EmploymentType;
    status: VacancyStatus | 'DELETED';
    salaryMin: number | null;
    salaryMax: number | null;
    category: string | null;
    company: string;
    companyDetail: { id: string; name: string; city: string | null };
  };
  sources: string[];
}

/** Bentuk error dari Gateway (AllExceptionsFilter / ValidationPipe) */
export interface ApiErrorBody {
  statusCode: number;
  message: string | string[];
  error?: string;
  path?: string;
  failedServices?: { service: string; status: number; message: string }[];
}
