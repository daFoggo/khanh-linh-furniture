import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { Client } from "pg"
import { expect, test } from "vite-plus/test"

import { migrateDb, migrationsFolder } from "../migrate.server.ts"
import { asAdmin, createEmptyDatabase, createTestDb } from "./test-db.ts"
import { adminUrl, appUrl } from "./urls.ts"

async function tables(database: string) {
  const client = new Client({ connectionString: adminUrl(database) })
  await client.connect()
  const { rows } = await client.query<{ name: string }>(
    "select tablename as name from pg_tables where schemaname = 'public' order by tablename"
  )
  await client.end()
  return rows.map(({ name }) => name)
}

test("a second run changes nothing", async () => {
  const name = await createEmptyDatabase()
  await migrateDb(adminUrl(name), appUrl(name))
  const first = await tables(name)
  await migrateDb(adminUrl(name), appUrl(name))
  expect(first).toContain("product")
  expect(await tables(name)).toEqual(first)
})

test("the apps can read in a schema that is closed by default", async () => {
  const name = await createEmptyDatabase()
  await asAdmin("revoke usage on schema public from public", name)
  await migrateDb(adminUrl(name), appUrl(name))
  const client = new Client({ connectionString: appUrl(name) })
  await client.connect()
  const { rowCount } = await client.query("select * from product")
  await client.end()
  expect(rowCount).toBe(0)
})

test("a broken file leaves nothing of the files before it", async () => {
  const name = await createEmptyDatabase()
  const folder = await mkdtemp(join(tmpdir(), "migrations-"))
  await cp(migrationsFolder, folder, { recursive: true })
  const journalFile = join(folder, "meta/_journal.json")
  const journal = await readFile(journalFile, "utf8")
  await writeFile(
    journalFile,
    journal.replace(
      /\}\s*\]/,
      '}, { "idx": 99, "version": "7", "when": 99999999999999, "tag": "broken", "breakpoints": true }]'
    )
  )
  await writeFile(
    join(folder, "broken.sql"),
    "create table half (id int);\n--> statement-breakpoint\ncreate tabel oops;"
  )

  await expect(migrateDb(adminUrl(name), appUrl(name), folder)).rejects.toThrow(
    "create tabel oops"
  )
  expect(await tables(name)).toEqual([])
  await rm(folder, { recursive: true })
})

test.each([
  "create table extra (id int)",
  "alter table product add column extra int",
  "drop table product",
  "delete from product",
  "delete from photo",
  "delete from revision",
  "update revision set version = 9",
  "truncate product",
])("the account of the apps may not %s", async (statement) => {
  const { db } = await createTestDb()
  await expect(db.$client.query(statement)).rejects.toMatchObject({
    code: "42501",
  })
})
