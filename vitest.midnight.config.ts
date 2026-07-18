import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/midnight/vaultRun.local.test.ts'],
    testTimeout: 360_000,
    hookTimeout: 360_000,
  },
})
