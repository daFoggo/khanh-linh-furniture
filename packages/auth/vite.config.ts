import { defineConfig } from "vite-plus"

export default defineConfig({
  test: {
    globalSetup: "../db/src/__tests__/global-setup.ts",
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})
