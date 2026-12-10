import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from './Modal';
import { Pagination } from './Pagination';
import { ApplicationStatusBadge } from './Badge';
import { EmptyState, ErrorState } from './States';
import { ApiError } from '../../services/api-client';

describe('Modal', () => {
  it('aksesibel, fokus masuk ke dialog, Esc menutup', async () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="Judul dialog"><input aria-label="isian" /></Modal>);
    const dialog = screen.getByRole('dialog', { name: 'Judul dialog' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
  it('mengetik tidak memindahkan fokus (onClose inline tidak memicu ulang efek)', async () => {
    render(<Modal open onClose={() => undefined} title="T"><input aria-label="isian" /></Modal>);
    const input = screen.getByLabelText('isian');
    await userEvent.click(input);
    await userEvent.type(input, 'abc');
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('abc');
  });
});

describe('Pagination', () => {
  it('navigasi halaman', async () => {
    const onChange = vi.fn();
    render(<Pagination page={2} totalPages={5} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Halaman 2' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Halaman berikutnya' }));
    expect(onChange).toHaveBeenCalledWith(3);
  });
  it('tidak dirender untuk satu halaman', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={() => undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Badge & states', () => {
  it('label status lamaran berbahasa Indonesia', () => {
    render(<ApplicationStatusBadge status="REVIEWED" />);
    expect(screen.getByText('Ditinjau')).toBeInTheDocument();
  });
  it('ErrorState menampilkan pesan server dan tombol coba lagi', async () => {
    const retry = vi.fn();
    render(<ErrorState error={new ApiError('Layanan lamaran mati', 503)} onRetry={retry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Layanan lamaran mati');
    await userEvent.click(screen.getByRole('button', { name: /coba lagi/i }));
    expect(retry).toHaveBeenCalled();
  });
  it('EmptyState', () => {
    render(<EmptyState title="Kosong" description="Tidak ada data" />);
    expect(screen.getByText('Kosong')).toBeInTheDocument();
  });
});
