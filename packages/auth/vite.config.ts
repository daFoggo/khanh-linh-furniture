import { defineConfig } from "vite-plus"

export default defineConfig({
  test: { globalSetup: "../db/src/__tests__/global-setup.ts" },
})
