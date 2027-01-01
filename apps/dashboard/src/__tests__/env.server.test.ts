import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../../web/.env.example", import.meta.url), "utf8")
)

const noR2 = {
  R2_ACCOUNT_ID: "",
  R2_BUCKET: "",
  R2_ACCESS_KEY_ID: "",
  R2_SECRET_ACCESS_KEY: "",
  R2_ENDPOINT: "",
}

function load(changes: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries({
    ...noR2,
    ...example,
    ...changes,
  })) {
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

test("photos on R2 need all of its variables, and then no DATA_DIR", async () => {
  const output = vi.spyOn(console, "error").mockReturnValue()
  const r2 = {
    DATA_DIR: "",
    R2_ACCOUNT_ID: "account",
    R2_BUCKET: "bucket",
    R2_ACCESS_KEY_ID: "key",
    R2_SECRET_ACCESS_KEY: "secret",
  }
  await expect(load({ ...r2, R2_BUCKET: "" })).rejects.toThrow(
    "Invalid environment variables"
  )
  expect(JSON.stringify(output.mock.calls)).toContain("R2_BUCKET")
  vi.resetModules()
  await expect(load(r2)).resolves.toBeDefined()
})
