import { useState, type ReactNode } from 'react';
import { seekerApi } from '../../services/seeker-api';
import { toApiError } from '../../services/api-client';
import { useToast } from '../../components/ui/Toast';
import type { Resume } from '../../types/api';

/**
 * Membuka CV di tab baru. CV berupa tautan dibuka langsung; CV unggahan diambil dulu dengan token login
 * karena berkasnya hanya boleh dibaca pemilik dan perusahaan yang dilamar.
 */
export function ResumeLink({ resume, className, label, children }: {
  resume: Pick<Resume, 'id' | 'fileUrl' | 'fileName'>; className?: string; label?: string; children: ReactNode;
}) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);

  if (!resume.fileName) {
    return <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer" className={className} aria-label={label}>{children}</a>;
  }

  const open = async () => {
    // Tab dibuka saat klik (sebelum await) agar tidak diblokir popup blocker.
    const tab = window.open('', '_blank');
    if (tab) tab.opener = null;
    setLoading(true);
    try {
      const blob = await seekerApi.resumeFile(resume.id);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      tab?.close();
      toast.error('CV tidak dapat dibuka', toApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return <button type="button" onClick={open} disabled={loading} aria-busy={loading} className={className} aria-label={label}>{children}</button>;
}
