import { connect, createServer } from "node:net"
import { inspect } from "node:util"

import { sql } from "drizzle-orm"
import type { PoolClient } from "pg"
import { expect, test, vi } from "vite-plus/test"

import { createDb, type Db, type Tx } from "../client.server.ts"
import { createUser } from "../users.server.ts"
import { createTestDb } from "./test-db.ts"
import { appUrl } from "./urls.ts"

type Run = (tx: Tx) => Promise<void>

const lose = (client: PoolClient) => {
  client.query("select pg_terminate_backend(pg_backend_pid())").catch(() => {})
}

test("a query works again after Postgres closed every connection", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const { db, admin } = await createTestDb()
  await db.execute("select 1")
  await admin.execute(
    "select pg_terminate_backend(pid) from pg_stat_activity where usename = 'khanh_linh_test' and datname = current_database()"
  )
  await vi.waitFor(() => expect(log).toHaveBeenCalled())

  const { rows } = await db.execute("select 1 as answer")
  expect(rows).toEqual([{ answer: 1 }])
})

test.each([
  ["a transaction", (db: Db | Tx, run: Run) => db.transaction(run)],
  [
    "a nested transaction",
    (db: Db | Tx, run: Run) => db.transaction((tx) => tx.transaction(run)),
  ],
])(
  "%s that loses its connection fails with its own error",
  async (_, start) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    log.mockClear()
    const { db, admin } = await createTestDb()
    await expect(
      start(db, async (tx) => {
        const { rows } = await tx.execute("select pg_backend_pid() as pid")
        await admin.execute(
          sql`select pg_terminate_backend(${rows[0]?.["pid"]})`
        )
        await vi.waitFor(() => expect(log).toHaveBeenCalled())
        await tx.execute("select 1")
      })
    ).rejects.toThrow("Failed query: select 1")

    const { rows } = await db.execute("select 1 as answer")
    expect(rows).toEqual([{ answer: 1 }])
  }
)

test("transactions that cannot begin give their connection back", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  const { db } = await createTestDb()
  const pool = db.$client
  pool.on("acquire", lose)
  const lost = Array.from({ length: 20 }, () =>
    db.transaction((tx) => tx.execute("select 1"))
  )
  const results = await Promise.allSettled(lost)
  for (const result of results)
    expect(result).toMatchObject({
      status: "rejected",
      reason: { query: "begin" },
    })
  pool.off("acquire", lose)

  const { rows } = await db.execute("select 1 as answer")
  expect(rows).toEqual([{ answer: 1 }])
})

test("a failed query says why, and keeps the values out of the log", async () => {
  const db = createDb("postgres://nobody@localhost:1/none")
  const error: unknown = await createUser(db, {
    email: "lan@test.vn",
    name: "Lan",
    role: "staff",
    password: "mat khau dai",
  }).catch((reason: unknown) => reason)
  await db.$client.end()

  expect(String(error)).toContain('insert into "user"')
  expect(String(error)).toContain("ECONNREFUSED")
  const everything = inspect(error, { depth: 9, showHidden: true })
  expect(everything).not.toContain("lan@test.vn")
  expect(everything).not.toContain("scrypt$")
})

test("a query that Postgres never answers is given up", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {})
  let isSilent = false
  const target = new URL(appUrl())
  const proxy = createServer((client) => {
    const server = connect(Number(target.port || 5432), target.hostname)
    client.on("data", (data) => isSilent || server.write(data))
    server.on("data", (data) => client.write(data))
    client.on("close", () => server.destroy())
    server.on("error", () => client.destroy())
    client.on("error", () => {})
  })
  await new Promise<void>((resolve) => proxy.listen(0, resolve))
  const address = proxy.address()
  if (!address || typeof address === "string") throw new Error("no port")
  const url = new URL(target.href)
  url.port = String(address.port)
  const db = createDb(url.href)
  await db.execute("select 1")

  isSilent = true
  await expect(db.execute("select 2")).rejects.toMatchObject({
    cause: { message: "Query read timeout" },
  })
  isSilent = false
  const { rows } = await db.execute("select 3 as answer")
  expect(rows).toEqual([{ answer: 3 }])
  await db.$client.end()
  proxy.close()
}, 20_000)
