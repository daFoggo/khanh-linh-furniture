import { spawn } from "node:child_process"
import type { ChildProcess } from "node:child_process"
import { once } from "node:events"

import { expect } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import { migrateDb } from "@workspace/db/migrate"
import type { Settings } from "@workspace/db/settings"

import { databaseAt, databaseName, photosOnDisk, serverUrl } from "./database"
import { originOf, ports } from "./ports"
import { addShop, settings } from "./shop"

async function onServer(...statements: string[]) {
  const server = createDb(serverUrl)
  for (const statement of statements) {
    // oxlint-disable-next-line no-await-in-loop -- a database is dropped before it is made again
    await server.execute(statement)
  }
  await server.$client.end()
}

const answers = (origin: string, server: ChildProcess) =>
  expect
    .poll(
      async () =>
        server.exitCode ??
        (await fetch(`${origin}/api/health`).catch(() => undefined))?.ok,
      { message: `the server at ${origin}`, timeout: 20_000 }
    )
    .toBe(true)

export async function openShop(
  name:
    | "homeShop"
    | "roomsShop"
    | "helpShop"
    | "articlesShop"
    | "sellerShop"
    | "visitsShop"
) {
  const origin = originOf(name)
  if (await fetch(origin).catch(() => undefined))
    throw new Error(`another server answers at ${origin}`)
  const database = `${databaseName}_${name.toLowerCase()}`
  const adminUrl = databaseAt("postgres", database)
  const appUrl = databaseAt("khanh_linh_e2e", database)
  const drop = `drop database if exists ${database} with (force)`
  await onServer(drop, `create database ${database}`)
  await migrateDb(adminUrl, appUrl)
  const db = createDb(adminUrl)
  await addShop(db)

  const server = spawn("node", [".output/server/index.mjs"], {
    env: {
      ...process.env,
      PORT: String(ports[name]),
      APP_URL: origin,
      DATABASE_URL: appUrl,
      ...photosOnDisk,
      CLIENT_IP_HEADER: "X-Address",
      SHARED_DATA_SECONDS: "0",
    },
    stdio: "ignore",
  })
  await answers(origin, server)

  const sql = async (text: string, ...values: unknown[]) => {
    await db.$client.query(text, values)
  }

  return {
    origin,
    db,
    sql,
    putOnSale: (percent: number, slugs: string[]) =>
      sql(
        `with added as (
          insert into promotion (name, percent, starts_on, ends_on)
          values ('Sale', $1, '2020-01-01', '2099-12-31') returning id
        )
        insert into promotion_product (promotion_id, product_id)
        select added.id, product.id from added, product where slug = any($2)`,
        percent,
        slugs
      ),
    fillRoom: (slug: string, inPhoto: string[], more: string[]) =>
      sql(
        `insert into room_product (room_id, product_id, in_photo, position)
        select room.id, product.id, place <= $3, place
        from room, unnest($2::text[]) with ordinality as wanted (slug, place)
          inner join product on product.slug = wanted.slug
        where room.slug = $1`,
        slug,
        [...inPhoto, ...more],
        inPhoto.length
      ),
    sellOut: (...slugs: string[]) =>
      sql(
        `update variant set stock = 'sold-out'
        where product_id in (select id from product where slug = any($1))`,
        slugs
      ),
    setPolicy: (changes: Partial<Settings["policy"]>) =>
      sql(
        "update setting set value = $1 where key = 'policy'",
        JSON.stringify({ ...settings.policy, ...changes })
      ),
    close: async () => {
      const stopped = once(server, "exit")
      server.kill()
      await stopped
      await db.$client.end()
      await onServer(drop)
    },
  }
}

export type OwnShop = Awaited<ReturnType<typeof openShop>>
