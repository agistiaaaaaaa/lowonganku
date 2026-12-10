import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { tokenStore } from '../utils/token-store';

afterEach(() => {
  cleanup();
  // tokenStore.clear() juga membersihkan cache memori, bukan hanya sessionStorage,
  // agar sesi dari satu test tidak bocor ke test berikutnya.
  tokenStore.clear();
  sessionStorage.clear();
});
