import { randomUUID } from "node:crypto"

import { Client } from "pg"
import { afterAll } from "vite-plus/test"

import { createDb, type Db } from "../client.server.ts"
import { migrateDb } from "../migrate.server.ts"
import { adminUrl, appUrl } from "./urls.ts"

export async function asAdmin(statement: string, database?: string) {
  const client = new Client({ connectionString: adminUrl(database) })
  await client.connect()
  await client.query(statement)
  await client.end()
}

const names: string[] = []
const pools: Db[] = []

afterAll(async () => {
  await Promise.all(pools.map((db) => db.$client.end()))
  await Promise.all(
    names.map((name) => asAdmin(`drop database ${name} with (force)`))
  )
})

export async function createEmptyDatabase() {
  const name = `test_${randomUUID().replaceAll("-", "")}`
  await asAdmin(`create database ${name}`)
  names.push(name)
  return name
}

export async function createTestDb() {
  const name = await createEmptyDatabase()
  await migrateDb(adminUrl(name), appUrl(name))
  const db = createDb(appUrl(name))
  const admin = createDb(adminUrl(name))
  pools.push(db, admin)
  return { db, admin }
}
