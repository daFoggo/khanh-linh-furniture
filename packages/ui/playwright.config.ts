import { defineConfig, devices } from "@playwright/test"

const isCI = !!process.env.CI
const port = process.env.E2E_PORT ? Number(process.env.E2E_PORT) + 90 : 5650
const baseURL = `http://localhost:${port}`

export default defineConfig({
  testDir: "./gallery",
  fullyParallel: true,
  forbidOnly: isCI,
  failOnFlakyTests: isCI,
  retries: isCI ? 2 : 0,
  reporter: "list",
  use: { baseURL, trace: "on-first-retry" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  webServer: {
    command: `vp build --config gallery/vite.config.ts && vp preview --config gallery/vite.config.ts --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
  },
})
