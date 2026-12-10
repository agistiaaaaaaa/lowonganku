import { defineConfig } from 'vitest/config';

/**
 * Integration test: modul services/* frontend memanggil API Gateway SUNGGUHAN.
 * jsdom diset ke origin http://localhost:5173 sehingga CORS Gateway ikut teruji.
 */
export default defineConfig({
  test: {
    environment: 'jsdom',
    environmentOptions: { jsdom: { url: 'http://localhost:5173' } },
    include: ['src/**/*.integration.ts'],
    testTimeout: 30000,
    fileParallelism: false,
  },
});
