import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.api.spec.ts'],
    environment: 'node',
    pool: 'threads',
    maxWorkers: 1,
    testTimeout: 45_000,
    hookTimeout: 45_000,
    fileParallelism: false,
    sequence: {
      concurrent: false,
    },
    reporters: ['verbose'],
  },
});
