import { afterEach, expect, test, vi } from "vite-plus/test"

function load(APP_URL: string) {
  vi.stubEnv("APP_URL", APP_URL)
  return import("../env.server")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

test.each(["http://localhost:3000", "https://app.test"])(
  "accepts %s",
  async (url) => {
    await expect(load(url)).resolves.toHaveProperty("env.APP_URL", url)
  }
)

test.each(["http://app.test", "ftp://localhost", ""])(
  "refuses %j",
  async (url) => {
    vi.spyOn(console, "error").mockReturnValue()
    await expect(load(url)).rejects.toThrow(/environment variables/)
  }
)
