import { randomUUID } from "node:crypto"

import { createDb } from "@workspace/db/client"
import { endSession } from "@workspace/db/sessions"
import type { Role } from "@workspace/db/user"
import { createUser } from "@workspace/db/users"

import { appUrl } from "./database"

const db = createDb(appUrl)

export async function newPerson(role: Role = "staff", start = "an") {
  const name = `${start}-${randomUUID().slice(0, 8)}`
  await createUser(db, {
    name,
    email: `${name}@example.test`,
    role,
    password: "password",
  })
  return name
}

export const endSessionToken = (token: string) => endSession(db, token)
