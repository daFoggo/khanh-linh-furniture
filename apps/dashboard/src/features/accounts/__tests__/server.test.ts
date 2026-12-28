import type { Db } from "@workspace/db/client"
import { createTestDb } from "@workspace/db/testing"
import {
  changeUser,
  checkSignIn,
  createUser,
  listUsers,
} from "@workspace/db/users"
import { beforeAll, expect, test, vi } from "vite-plus/test"

import { accountLockSchema } from "../schemas"
import { changeAccount, lockAccount, replacePassword } from "../server"

const shared = vi.hoisted<{ db?: Db }>(() => ({}))
vi.mock("@workspace/db/instance", () => ({
  get db() {
    return shared.db
  },
}))

const password = "mat khau dai"
const people = [
  { name: "Chủ", email: "chu@test.vn", role: "owner" },
  { name: "Chủ hai", email: "hai@test.vn", role: "owner" },
] as const
let db: Db

beforeAll(async () => {
  ;({ db } = await createTestDb())
  shared.db = db
  await Promise.all(
    people.map((person) => createUser(db, { ...person, password }))
  )
})

async function readOwner() {
  const users = await listUsers(db)
  const owner = users.find(({ email }) => email === "chu@test.vn")
  if (!owner) throw new Error("the owner is missing")
  return owner
}

test("an owner cannot lock, demote or reset the own account", async () => {
  const owner = await readOwner()
  const { id, name } = owner
  const refused = { status: 403, code: "own_account" }
  const tries = [
    async () => lockAccount(owner, { id, isLocked: true }),
    async () => changeAccount(owner, { id, name, role: "staff" }),
    async () => replacePassword(owner, { id, password: "mat khau moi" }),
  ]
  await Promise.all(
    tries.map((run) => expect(run()).rejects.toMatchObject(refused))
  )

  expect(await readOwner()).toEqual(owner)
  expect(await checkSignIn(db, owner.email, password)).toBeDefined()
})

test("an owner can change the own name", async () => {
  const owner = await readOwner()
  await changeAccount(owner, { id: owner.id, name: "Chủ mới", role: "owner" })
  expect(await readOwner()).toMatchObject({ name: "Chủ mới", role: "owner" })
})

test("a new own name does not undo a demotion that came first", async () => {
  const owner = await readOwner()
  await changeUser(db, owner.id, { role: "staff" })
  await changeAccount(owner, { id: owner.id, name: "Chủ cũ", role: "owner" })
  expect(await readOwner()).toMatchObject({ name: "Chủ cũ", role: "staff" })
})

test("an id that no row can have is refused before the database", () => {
  const [last, beyond] = [2 ** 31 - 1, 2 ** 31].map(
    (id) => accountLockSchema.safeParse({ id, isLocked: true }).success
  )
  expect({ last, beyond }).toEqual({ last: true, beyond: false })
})
