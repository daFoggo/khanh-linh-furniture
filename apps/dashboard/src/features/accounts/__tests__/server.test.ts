import { currentRequest, writeLine } from "@workspace/core/request/log"
import type { Db } from "@workspace/db/client"
import { createTestDb } from "@workspace/db/testing"
import type { User } from "@workspace/db/user"
import {
  changeUser,
  checkSignIn,
  createUser,
  listUsers,
} from "@workspace/db/users"
import { afterEach, beforeAll, expect, test, vi } from "vite-plus/test"

import { accountLockSchema } from "../schemas"
import {
  addAccount,
  changeAccount,
  lockAccount,
  replacePassword,
} from "../server"

const shared = vi.hoisted<{ db?: Db; session: User | null; address?: string }>(
  () => ({ session: null, address: "203.0.113.5" })
)
vi.mock("@workspace/db/instance", () => ({
  get db() {
    return shared.db
  },
}))
vi.mock("@workspace/auth/instance", () => ({
  auth: {
    load: () => Promise.resolve(shared.session),
    log: (event: string, details?: { actor?: number; account?: number }) => {
      writeLine({
        kind: "auth",
        event,
        address: shared.address,
        actor: details?.actor,
        account: details?.account,
      })
    },
  },
}))

const output = vi.spyOn(console, "error").mockReturnValue()
const lines = () => output.mock.calls.map(([line]) => JSON.parse(String(line)))
const inRequest = <T>(id: string, run: () => Promise<T>) =>
  currentRequest.run(
    { id, request: new Request("https://app.test/dashboard/accounts") },
    run
  )
afterEach(() => {
  output.mockClear()
})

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

test("account actions log auth events with actor and account ids only after success", async () => {
  const owner = await readOwner()
  await changeUser(db, owner.id, { role: "owner" })
  shared.session = { ...owner, role: "owner" }
  const secretEmail = "moi-log@test.vn"
  const secretPassword = "mat-khau-bi-mat-moi"

  await inRequest("req-create", () =>
    addAccount(owner, {
      name: "Mới",
      email: secretEmail,
      role: "staff",
      password: secretPassword,
    })
  )
  const created = (await listUsers(db)).find(
    ({ email }) => email === secretEmail
  )
  if (!created) throw new Error("created account missing")

  await expect(
    inRequest("req-dup", () =>
      addAccount(owner, {
        name: "Mới",
        email: secretEmail,
        role: "staff",
        password: secretPassword,
      })
    )
  ).rejects.toMatchObject({ status: 409, code: "email_taken" })

  await inRequest("req-name", () =>
    changeAccount(
      { ...owner, role: "owner" },
      { id: created.id, name: "Mới hai", role: "staff" }
    )
  )
  await inRequest("req-role", () =>
    changeAccount(
      { ...owner, role: "owner" },
      { id: created.id, name: "Mới hai", role: "owner" }
    )
  )
  await inRequest("req-lock", () =>
    lockAccount({ ...owner, role: "owner" }, { id: created.id, isLocked: true })
  )
  await inRequest("req-unlock", () =>
    lockAccount(
      { ...owner, role: "owner" },
      { id: created.id, isLocked: false }
    )
  )
  await inRequest("req-reset", () =>
    replacePassword(
      { ...owner, role: "owner" },
      { id: created.id, password: "mat-khau-reset-bi-mat" }
    )
  )
  await expect(
    inRequest("req-own", async () =>
      lockAccount({ ...owner, role: "owner" }, { id: owner.id, isLocked: true })
    )
  ).rejects.toMatchObject({ status: 403, code: "own_account" })
  await expect(
    inRequest("req-missing", async () =>
      lockAccount({ ...owner, role: "owner" }, { id: 999_999, isLocked: true })
    )
  ).rejects.toMatchObject({ status: 404 })

  expect(lines()).toEqual([
    {
      time: expect.any(String),
      requestId: "req-create",
      kind: "auth",
      event: "account-created",
      address: "203.0.113.5",
      actor: owner.id,
      account: created.id,
    },
    {
      time: expect.any(String),
      requestId: "req-role",
      kind: "auth",
      event: "role-changed",
      address: "203.0.113.5",
      actor: owner.id,
      account: created.id,
    },
    {
      time: expect.any(String),
      requestId: "req-lock",
      kind: "auth",
      event: "account-locked",
      address: "203.0.113.5",
      actor: owner.id,
      account: created.id,
    },
    {
      time: expect.any(String),
      requestId: "req-unlock",
      kind: "auth",
      event: "account-unlocked",
      address: "203.0.113.5",
      actor: owner.id,
      account: created.id,
    },
    {
      time: expect.any(String),
      requestId: "req-reset",
      kind: "auth",
      event: "password-reset",
      address: "203.0.113.5",
      actor: owner.id,
      account: created.id,
    },
  ])
  const printed = output.mock.calls.join("\n")
  expect(printed).not.toContain(secretEmail)
  expect(printed).not.toContain(secretPassword)
  expect(printed).not.toContain("mat-khau-reset-bi-mat")
})
