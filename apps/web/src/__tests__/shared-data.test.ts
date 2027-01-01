import { createAppRole, migrateDb } from "@workspace/db/migrate"
import { setting } from "@workspace/db/schema"
import { createEmptyDatabase } from "@workspace/db/testing"
import { afterAll, expect, test, vi } from "vite-plus/test"

import { databaseAt } from "../../e2e/helpers/database"
import { settings } from "../../e2e/helpers/shop"

const name = await createEmptyDatabase()
const adminUrl = databaseAt("postgres", name)
const appUrl = databaseAt("khanh_linh_test", name)
await createAppRole(adminUrl, appUrl)
await migrateDb(adminUrl, appUrl)
vi.stubEnv("APP_URL", "http://localhost:3000")
vi.stubEnv("DATABASE_URL", appUrl)
vi.stubEnv("DATA_DIR", "unused")
vi.stubEnv("SHARED_DATA_SECONDS", "")
const { db } = await import("@workspace/db/instance")
// oxlint-disable-next-line no-restricted-imports -- combines two features, as the home route does: docs/project-structure.md
const { readShell } = await import("@/features/shell/server")
// oxlint-disable-next-line no-restricted-imports -- combines two features, as the home route does: docs/project-structure.md
const { readHome } = await import("@/features/home/server")
const { readSitemap } = await import("@/lib/sitemap.server")
await db
  .insert(setting)
  .values(Object.entries(settings).map(([key, value]) => ({ key, value })))

afterAll(async () => {
  await db.$client.end()
  vi.unstubAllEnvs()
})

test.each([
  ["the frame of every page", readShell],
  ["the home page", readHome],
  ["the sitemap", readSitemap],
])("%s asks the database once for all who come", async (_name, read) => {
  const query = vi.spyOn(db.$client, "query")
  await Promise.all([read(), read(), read()])
  const first = query.mock.calls.length
  expect(first).toBeGreaterThan(0)
  await read()
  expect(query.mock.calls.length).toBe(first)
  query.mockClear()
  await read()
  expect(query).not.toHaveBeenCalled()
  query.mockRestore()
})
