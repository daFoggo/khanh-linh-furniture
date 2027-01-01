import { execFile } from "node:child_process"
import { join } from "node:path"
import { promisify } from "node:util"

import { expect, test } from "vite-plus/test"

import { createTestDb } from "../../src/__tests__/test-db.ts"
import { visit, visitSalt } from "../../src/schema.server.ts"
import { addVisit } from "../../src/visits.server.ts"

const script = join(import.meta.dirname, "../prune-visits.ts")

test("the command prunes with the account of the owner", async () => {
  const { db, admin } = await createTestDb()
  const add = (now: Date) =>
    addVisit(
      db,
      {
        address: "203.0.113.7",
        browser: "Firefox",
        kind: "view",
        path: "/",
        products: [],
        device: "phone",
      },
      now
    )
  await add(new Date("2020-01-01T00:00:00Z"))
  await add(new Date())
  const { stdout } = await promisify(execFile)("node", [script], {
    env: {
      ...process.env,
      DATABASE_ADMIN_URL: admin.$client.options.connectionString,
    },
  })
  expect(stdout).toBe("old visits are gone\n")
  expect(await db.select().from(visit)).toHaveLength(1)
  expect(await db.select().from(visitSalt)).toHaveLength(1)
})
