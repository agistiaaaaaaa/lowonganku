/** Tepat dua role pengguna akhir. SERVICE hanya untuk komunikasi mesin-ke-mesin internal. */
export enum Role {
  PENCARI = 'PENCARI',
  PERUSAHAAN = 'PERUSAHAAN',
}

export const SERVICE_ROLE = 'SERVICE' as const;
export type InternalRole = Role | typeof SERVICE_ROLE;

export enum ApplicationStatus {
  PENDING = 'PENDING',
  REVIEWED = 'REVIEWED',
  ACCEPTED = 'ACCEPTED',
  REJECTED = 'REJECTED',
}

/** Transisi status lamaran yang diizinkan. ACCEPTED dan REJECTED bersifat final. */
export const ALLOWED_STATUS_TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  [ApplicationStatus.PENDING]: [ApplicationStatus.REVIEWED, ApplicationStatus.REJECTED],
  [ApplicationStatus.REVIEWED]: [ApplicationStatus.ACCEPTED, ApplicationStatus.REJECTED],
  [ApplicationStatus.ACCEPTED]: [],
  [ApplicationStatus.REJECTED]: [],
};

export function canTransition(from: ApplicationStatus, to: ApplicationStatus): boolean {
  return ALLOWED_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}
