import { connect, createServer } from "node:net"

import { ApiError } from "@workspace/core/errors/api-error"
import { createDb } from "@workspace/db/client"
import type { Db } from "@workspace/db/client"
import { HashQueueFull } from "@workspace/db/password"
import { createTestDb } from "@workspace/db/testing"
import { beforeAll, expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import { orUnavailable } from "../unavailable.server"

let db: Db
let admin: Db
let dbUrl: string

beforeAll(async () => {
  const created = await createTestDb()
  db = created.db
  admin = created.admin
  const { connectionString } = db.$client.options
  if (typeof connectionString !== "string") {
    throw new Error("missing test connection string")
  }
  dbUrl = connectionString
})

test("turns a closed port into 503", async () => {
  const closed = createDb("postgres://nobody@localhost:1/none")
  try {
    await expect(
      orUnavailable(() => closed.execute("select 1"))
    ).rejects.toMatchObject({ status: 503 })
  } finally {
    await closed.$client.end()
  }
})

test("turns a terminated connection into 503", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  await expect(
    orUnavailable(() =>
      db.transaction(async (tx) => {
        const { rows } = await tx.execute("select pg_backend_pid() as pid")
        const pid = Number(rows[0]?.["pid"])
        await Promise.all([
          tx.execute("select pg_sleep(5)"),
          (async () => {
            await vi.waitFor(async () => {
              const active = await admin.execute(
                `select 1 from pg_stat_activity where pid = ${pid} and query like '%pg_sleep%'`
              )
              expect(active.rows).toHaveLength(1)
            })
            await admin.execute(`select pg_terminate_backend(${pid})`)
          })(),
        ])
      })
    )
  ).rejects.toMatchObject({ status: 503 })
  vi.restoreAllMocks()
})

test("turns statement_timeout into 503", async () => {
  await expect(
    orUnavailable(() =>
      db.transaction(async (tx) => {
        await tx.execute("set local statement_timeout = '50ms'")
        await tx.execute("select pg_sleep(1)")
      })
    )
  ).rejects.toMatchObject({ status: 503 })
})

test("turns query_timeout into 503", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  const target = new URL(dbUrl)
  let isSilent = false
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
  const proxied = new URL(dbUrl)
  proxied.port = String(address.port)
  const slow = createDb(proxied.href, { queryTimeout: 150 })
  try {
    await slow.execute("select 1")
    isSilent = true
    await expect(
      orUnavailable(() => slow.execute("select 2"))
    ).rejects.toMatchObject({ status: 503 })
  } finally {
    isSilent = false
    await slow.$client.end()
    proxy.close()
    vi.restoreAllMocks()
  }
})

test("turns an exhausted pool into 503", async () => {
  const tight = createDb(dbUrl, { max: 1, connectionTimeoutMillis: 100 })
  try {
    let release: (() => void) | undefined
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    const busy = tight.transaction(async (tx) => {
      await tx.execute("select 1")
      await held
    })
    await expect(
      orUnavailable(() => tight.execute("select 1"))
    ).rejects.toMatchObject({ status: 503 })
    release?.()
    await busy
  } finally {
    await tight.$client.end()
  }
})

test("turns HashQueueFull and multi-layer network causes into 503", async () => {
  await expect(
    orUnavailable(() => Promise.reject(new HashQueueFull()))
  ).rejects.toMatchObject({ status: 503 })
  const deep = new Error("outer", {
    cause: new Error("middle", {
      cause: Object.assign(new Error("reset"), { code: "ECONNRESET" }),
    }),
  })
  await expect(orUnavailable(() => Promise.reject(deep))).rejects.toMatchObject(
    { status: 503 }
  )
})

test("rethrows foreign key violations, ZodError, TypeError and ApiError unchanged", async () => {
  const fk = await orUnavailable(() =>
    db.execute(
      "insert into product (slug, name, category_id, material, tile_scale, position) values ('fk-test', 'FK', 999999, 'Vải', 80, 1)"
    )
  ).catch((error: unknown) => error)
  expect(fk).not.toBeInstanceOf(ApiError)
  expect(fk).toMatchObject({ cause: { code: "23503" } })

  const zod = await orUnavailable(() => {
    z.string().parse(123)
    return Promise.resolve()
  }).catch((error: unknown) => error)
  expect(zod).not.toBeInstanceOf(ApiError)
  expect(zod).toBeInstanceOf(z.core.$ZodError)

  const bug = new TypeError("cannot read")
  await expect(orUnavailable(() => Promise.reject(bug))).rejects.toBe(bug)

  const conflict = new ApiError(409, { code: "stale" })
  await expect(orUnavailable(() => Promise.reject(conflict))).rejects.toBe(
    conflict
  )
})
