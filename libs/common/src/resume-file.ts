/** Ukuran maksimum PDF CV yang diunggah. */
export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

/** Isi berkas CV antar-service (base64 di JSON, karena kontrak internal hanya memakai JSON). */
export interface ResumeFilePayload {
  ownerId: string;
  fileName: string;
  data: string;
}
