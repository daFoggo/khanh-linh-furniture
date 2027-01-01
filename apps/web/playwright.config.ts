import { defineConfig, devices } from "@playwright/test"

import {
  appUrl,
  cutUrl,
  emptyAppUrl,
  photosOnDisk,
} from "./e2e/helpers/database"
import { notOpenLog, originOf, ports } from "./e2e/helpers/ports"

const isCI = !!process.env.CI
const baseURL = originOf("web")
const dashboardOrigin = originOf("dashboard")
const brokenOrigin = originOf("brokenWeb")
const brokenDashboardOrigin = originOf("brokenDashboard")
const fakeCutoutUrl = `${originOf("fakeCutout")}/cutout`
const fakeCutoutToken = "e2e-cutout-token"

const nowhere = "postgres://nobody@localhost:1/none"
const app = {
  APP_URL: baseURL,
  DATABASE_URL: appUrl,
  ...photosOnDisk,
  CLIENT_IP_HEADER: "X-Address",
  SHARED_DATA_SECONDS: "0",
}
const appWithSwitches = {
  command:
    "vp build --config e2e/broken/vite.config.ts && node .output/broken/server/index.mjs 2> .output/broken/error.log",
  env: {
    ...app,
    PORT: String(ports.brokenWeb),
    APP_URL: brokenOrigin,
    DASHBOARD_ORIGIN: brokenDashboardOrigin,
  },
  url: `${brokenOrigin}/api/health`,
  reuseExistingServer: false,
}
const dashboardWithSwitches = {
  command:
    "vp build --config ../web/e2e/broken/dashboard/vite.config.ts && node .output/broken/server/index.mjs 2> .output/broken/error.log",
  cwd: "../dashboard",
  env: {
    ...app,
    PORT: String(ports.brokenDashboard),
    APP_URL: brokenOrigin,
  },
  url: `${brokenDashboardOrigin}/dashboard`,
  reuseExistingServer: false,
}
const appWithoutSettings = {
  command: "node .output/server/index.mjs",
  env: { ...app, PORT: String(ports.webWithoutSettings), DATABASE_URL: "" },
  port: ports.webWithoutSettings,
  reuseExistingServer: false,
}
const onDatabase = (
  cwd: string,
  name: keyof typeof ports,
  databaseUrl: string
) => ({
  command: "node .output/server/index.mjs",
  cwd,
  env: {
    ...app,
    PORT: String(ports[name]),
    APP_URL: cwd === "." ? originOf(name) : baseURL,
    DATABASE_URL: databaseUrl,
  },
  port: ports[name],
  reuseExistingServer: false,
})

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  failOnFlakyTests: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? undefined : 2,
  reporter: "list",
  use: { baseURL, locale: "vi-VN", trace: "on-first-retry" },
  projects: [
    {
      name: "chromium",
      testIgnore: "leave-early.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        // why: on Linux Chromium rounds each letter to whole pixels, so text there is up to 10% wider than on a phone, https://peter.sh/experiments/chromium-command-line-switches/#font-render-hinting
        launchOptions: { args: ["--font-render-hinting=none"] },
      },
    },
    {
      name: "phone",
      testMatch: "unsaved.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
      },
    },
    {
      name: "webkit",
      testMatch: ["unsaved.spec.ts", "leave-early.spec.ts", "drawer.spec.ts"],
      timeout: 60_000,
      expect: { timeout: 15_000 },
      use: { ...devices["Desktop Safari"] },
    },
  ],
  webServer: [
    {
      command: "vp build && node .output/server/index.mjs",
      env: {
        PORT: String(ports.web),
        DASHBOARD_ORIGIN: dashboardOrigin,
        ...app,
      },
      url: `${baseURL}/api/health`,
      reuseExistingServer: false,
    },
    {
      command: "node e2e/helpers/fake-cutout-server.mjs",
      env: {
        CUTOUT_PORT: String(ports.fakeCutout),
        CUTOUT_TOKEN: fakeCutoutToken,
      },
      url: `${originOf("fakeCutout")}/health`,
      reuseExistingServer: false,
    },
    {
      command: "vp build && node .output/server/index.mjs 2> .output/error.log",
      cwd: "../dashboard",
      env: {
        PORT: String(ports.dashboard),
        CUTOUT_URL: fakeCutoutUrl,
        CUTOUT_TOKEN: fakeCutoutToken,
        ...app,
      },
      url: `${dashboardOrigin}/dashboard`,
      reuseExistingServer: false,
    },
    appWithSwitches,
    dashboardWithSwitches,
    appWithoutSettings,
    onDatabase(".", "webWithoutDatabase", nowhere),
    onDatabase("../dashboard", "dashboardWithoutDatabase", nowhere),
    onDatabase(".", "webOnCutLine", cutUrl),
    {
      ...onDatabase(".", "webNotOpen", emptyAppUrl),
      command: `node .output/server/index.mjs 2> ${notOpenLog}`,
    },
    onDatabase("../dashboard", "dashboardNotOpen", emptyAppUrl),
  ],
})
