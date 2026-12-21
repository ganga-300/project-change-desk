import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    setupFiles: ['src/__tests__/setup.ts'],
    // Integration tests share one database; run files one after another.
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
