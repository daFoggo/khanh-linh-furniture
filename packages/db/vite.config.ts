import { defineConfig } from "vite-plus"

export default defineConfig({
  test: { globalSetup: "./src/__tests__/global-setup.ts" },
})
