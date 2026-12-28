import { mkdir, rm } from "node:fs/promises"

import { createDb } from "@workspace/db/client"
import { createAppRole, migrateDb } from "@workspace/db/migrate"
import { createUser } from "@workspace/db/users"

import {
  adminUrl,
  appUrl,
  databaseName,
  photoDir,
  serverUrl,
} from "./helpers/database"

const people = [
  { name: "lan", role: "staff" },
  { name: "minh", role: "staff" },
  { name: "chu", role: "owner" },
] as const

export default async function resetDatabase() {
  await rm(photoDir, { recursive: true, force: true })
  await mkdir(photoDir, { recursive: true })
  const server = createDb(serverUrl)
  await server.execute(`drop database if exists ${databaseName} with (force)`)
  await server.execute(`create database ${databaseName}`)
  await server.$client.end()
  await createAppRole(adminUrl, appUrl)
  await migrateDb(adminUrl, appUrl)
  const db = createDb(appUrl)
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
