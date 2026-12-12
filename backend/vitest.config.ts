
import { config } from 'dotenv';
import { defineConfig } from 'vitest/config';

const testEnv = config({
  path: '.env.test',
  override: true,
  quiet: true,
}).parsed ?? {};

export default defineConfig({
  test: {
    env: testEnv,
    setupFiles: ['./tests/setup.ts'],
    testTimeout: 10000,
    fileParallelism: false,
  },
});
