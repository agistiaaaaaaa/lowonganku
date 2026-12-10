import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

/** Konfirmasi tindakan berisiko. Pengganti window.confirm yang konsisten dan aksesibel. */
export function ConfirmDialog({ open, title, description, confirmLabel = 'Ya, lanjutkan', danger, loading, onConfirm, onClose }: {
  open: boolean; title: string; description: string; confirmLabel?: string; danger?: boolean; loading?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm"
      footer={<>
        <Button variant="outline" onClick={onClose} disabled={loading}>Batal</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>{confirmLabel}</Button>
      </>}>
      <p className="text-sm leading-relaxed text-muted">{description}</p>
    </Modal>
  );
}
