import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Client } from "pg"
import { expect, test } from "vite-plus/test"
import { z } from "zod/mini"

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

async function databaseAfter(files: number) {
  const name = await createEmptyDatabase()
  const folder = await mkdtemp(join(tmpdir(), "migrations-"))
  await cp(migrationsFolder, folder, { recursive: true })
  const journalFile = join(folder, "meta/_journal.json")
  const { entries, ...journal } = z
    .looseObject({ entries: z.array(z.looseObject({ tag: z.string() })) })
    .parse(JSON.parse(await readFile(journalFile, "utf8")))
  await writeFile(
    journalFile,
    JSON.stringify({ ...journal, entries: entries.slice(0, files) })
  )
  const client = new Client({ connectionString: adminUrl(name) })
  await client.connect()
  await migrate(drizzle({ client }), { migrationsFolder: folder })
  await rm(folder, { recursive: true })
  return { name, client }
}

test("posts arrive in a database that already has revisions, and a second run changes nothing", async () => {
  const { name, client } = await databaseAfter(3)
  const old = ["product", "room", "promotion", "faq", "showroom", "setting"]
  const add = (entity: string) =>
    client.query(
      "insert into revision (entity, entity_id, version, action, data) values ($1, 1, 1, 'created', '{}')",
      [entity]
    )
  for (const entity of old) await add(entity) // oxlint-disable-line no-await-in-loop -- one client runs one query at a time
  const all = async () =>
    (await client.query("select * from revision order by id")).rows
  const before = await all()
  await expect(add("post")).rejects.toThrow("revision_entity_known")

  await migrateDb(adminUrl(name), appUrl(name))
  await migrateDb(adminUrl(name), appUrl(name))
  expect(before).toHaveLength(6)
  expect(await all()).toEqual(before)
  await add("post")
  await expect(add("page")).rejects.toThrow("revision_entity_known")
  await client.end()
})

test("the version before can still write and read posts once they have a writer", async () => {
  const { name, client } = await databaseAfter(5)
  const columns = "slug, title, summary, content"
  const add = (slug: string) =>
    client.query(
      `insert into post (${columns}) values ($1, 'Bài', '', '{"type": "doc", "content": []}') returning id`,
      [slug]
    )
  await add("truoc")
  await migrateDb(adminUrl(name), appUrl(name))
  await add("sau")
  await client.query("update post set author_name = 'Lan' where slug = 'sau'")
  await client.query("update post set title = 'Mới' where slug = 'sau'")
  const { rows } = await client.query(
    "select slug, title, author_name, author_note from post order by id"
  )
  expect(rows).toEqual([
    { slug: "truoc", title: "Bài", author_name: null, author_note: null },
    { slug: "sau", title: "Mới", author_name: "Lan", author_note: null },
  ])
  await client.end()
})

test("an upgrade keeps the products and the history that are there", async () => {
  const { name, client } = await databaseAfter(2)
  await client.query(`
    insert into category (slug, name, position) values ('sofa', 'Ghế dài', 3);
    insert into product (slug, name, category_id, material, tile_scale, position)
      values ('sofa-an', 'Sofa An', 1, 'Vải', 80, 1);
    insert into revision (entity, entity_id, version, data)
      values ('product', 1, 1, '{"a": 1}'), ('product', 1, 2, '{"a": 2}');
    insert into setting (key, value, version) values ('policy', '{"b": 1}', 4);
  `)

  await migrateDb(adminUrl(name), appUrl(name))
  const all = async (statement: string) => (await client.query(statement)).rows
  expect(await all("select slug, category_id from product")).toEqual([
    { slug: "sofa-an", category_id: 1 },
  ])
  expect(
    await all("select version, action, data from revision order by version")
  ).toEqual([
    { version: 1, action: "created", data: { a: 1 } },
    { version: 2, action: "saved", data: { a: 2 } },
  ])
  expect(await all("select id, value, version from setting")).toEqual([
    { id: 1, value: { b: 1 }, version: 4 },
  ])
  expect(
    await all("select name, position from category where slug = 'sofa'")
  ).toEqual([{ name: "Ghế dài", position: 3 }])
  expect(await all("select slug from category")).toHaveLength(7)
  await client.end()
})

test("the apps can search without accents", async () => {
  const { db } = await createTestDb()
  const { rows } = await db.$client.query(
    "select unaccent('Ghế Đôn đỏ') as text"
  )
  expect(rows).toEqual([{ text: "Ghe Don do" }])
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
  "insert into category (slug, name, position) values ('x', 'X', 9)",
  "update category set name = 'X'",
  "delete from category",
  'delete from "user"',
  "delete from product",
  "delete from photo",
  "update photo set width = 1",
  "update session set user_id = 1",
  "delete from revision",
  "delete from faq",
  "delete from room",
  "delete from post",
  "delete from promotion",
  "delete from showroom",
  "delete from setting",
  "update revision set action = 'saved'",
  "update revision set version = 9",
  "truncate product",
  "update visit set path = '/'",
  "delete from visit",
  "update visit_day set views = 9",
  "delete from visit_day",
  "update visit_salt set salt = 'x'",
])("the account of the apps may not %s", async (statement) => {
  const { db } = await createTestDb()
  await expect(db.$client.query(statement)).rejects.toMatchObject({
    code: "42501",
  })
})
