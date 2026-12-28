import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../../web/.env.example", import.meta.url), "utf8")
)

function load(changes: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries({ ...example, ...changes })) {
    vi.stubEnv(name, value)
  }
  return import("../env.server")
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  vi.resetModules()
})

test("accepts the example file", async () => {
  await expect(load({})).resolves.toBeDefined()
})

test("fails on start without DATABASE_URL, APP_URL or DATA_DIR", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  for (const changes of [
    { DATABASE_URL: "" },
    { APP_URL: "" },
    { DATA_DIR: "" },
    { CLIENT_IP_HEADER: "X-Forwarded-For" },
  ]) {
    vi.resetModules()
    // oxlint-disable-next-line no-await-in-loop -- each env value reloads the module
    await expect(load(changes)).rejects.toThrow("Invalid environment variables")
  }
})
