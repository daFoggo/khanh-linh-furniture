import { mkdir, rm } from "node:fs/promises"

import { createDb } from "@workspace/db/client"
import { createAppRole, migrateDb } from "@workspace/db/migrate"
import { createUser } from "@workspace/db/users"

import {
  adminUrl,
  appUrl,
  databaseName,
  emptyAdminUrl,
  emptyAppUrl,
  emptyDatabaseName,
  photoDir,
  serverUrl,
} from "./helpers/database"
import { addShop, closeShop } from "./helpers/shop"

const people = [
  { name: "lan", role: "staff" },
  { name: "minh", role: "staff" },
  { name: "chu", role: "owner" },
] as const

export default async function resetDatabase() {
  await rm(photoDir, { recursive: true, force: true })
  await mkdir(photoDir, { recursive: true })
  const server = createDb(serverUrl)
  for (const name of [databaseName, emptyDatabaseName]) {
    // oxlint-disable-next-line no-await-in-loop -- Postgres makes one copy of its template at a time
    await server.execute(`drop database if exists ${name} with (force)`)
    // oxlint-disable-next-line no-await-in-loop -- Postgres makes one copy of its template at a time
    await server.execute(`create database ${name}`)
  }
  await server.$client.end()
  await createAppRole(adminUrl, appUrl)
  await migrateDb(adminUrl, appUrl)
  await migrateDb(emptyAdminUrl, emptyAppUrl)
  await addPeople(appUrl)
  await addPeople(emptyAppUrl)
  await addShop()
  await closeShop()
}

async function addPeople(url: string) {
  const db = createDb(url)
  await Promise.all(
    people.map(({ name, role }) =>
      createUser(db, {
        name,
        email: `${name}@example.test`,
        role,
        password: "password",
      })
    )
  )
  await db.$client.end()
}
