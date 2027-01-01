import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { afterEach, expect, test, vi } from "vite-plus/test"

const example = parseEnv(
  readFileSync(new URL("../../.env.example", import.meta.url), "utf8")
)

const noR2 = {
  R2_ACCOUNT_ID: "",
  R2_BUCKET: "",
  R2_ACCESS_KEY_ID: "",
  R2_SECRET_ACCESS_KEY: "",
  R2_ENDPOINT: "",
}

function load(changes: Record<string, string>) {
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

test("shared data is kept 15 seconds, unless SHARED_DATA_SECONDS says otherwise", async () => {
  await expect(load({ SHARED_DATA_SECONDS: "" })).resolves.toMatchObject({
    sharedDataSeconds: 15,
  })
  vi.resetModules()
  await expect(load({ SHARED_DATA_SECONDS: "0" })).resolves.toMatchObject({
    sharedDataSeconds: 0,
  })
  vi.resetModules()
  await expect(load({ SHARED_DATA_SECONDS: "-1" })).rejects.toThrow(
    "SHARED_DATA_SECONDS"
  )
})
