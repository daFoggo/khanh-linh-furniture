import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../.env.example", import.meta.url), "utf8")
)

function load(changes: Record<string, string>) {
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

test("a server without a database address fails here, where each request is logged", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  await expect(load({ DATABASE_URL: "" })).rejects.toThrow(
    "Invalid environment variables"
  )
})

test("a server without DATA_DIR fails on start", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  await expect(load({ DATA_DIR: "" })).rejects.toThrow(
    "Invalid environment variables"
  )
})

test("refuses CLIENT_IP_HEADER=X-Forwarded-For and accepts a single-address proxy header", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  for (const header of [
    "X-Forwarded-For",
    "x-forwarded-for",
    " X-Forwarded-For ",
  ]) {
    vi.resetModules()
    // oxlint-disable-next-line no-await-in-loop -- each env value reloads the module
    await expect(load({ CLIENT_IP_HEADER: header })).rejects.toThrow(
      "Invalid environment variables"
    )
  }
  vi.resetModules()
  await expect(
    load({ CLIENT_IP_HEADER: "CF-Connecting-IP" })
  ).resolves.toBeDefined()
})
