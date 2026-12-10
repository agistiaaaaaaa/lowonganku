import { Role } from '@lowonganku/common';

/** Isi JWT publik yang diterbitkan Gateway. */
export interface AuthUser {
  sub: string;
  email: string;
  role: Role;
  name?: string;
  companyId?: string;
}
