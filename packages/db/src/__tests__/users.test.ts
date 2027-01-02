import type { BinaryLike } from "node:crypto"
import type * as Crypto from "node:crypto"

import { eq } from "drizzle-orm"
import { beforeAll, expect, test, vi } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import * as passwords from "../password.server.ts"
import { session, user } from "../schema.server.ts"
import { endSession, findSession, startSession } from "../sessions.server.ts"
import { newAccountSchema } from "../user.ts"
import {
  changePassword,
  changeUser,
  checkSignIn,
  createUser,
  listUsers,
  resetPassword,
} from "../users.server.ts"
import { createTestDb } from "./test-db.ts"

vi.mock("../password.server.ts", { spy: true })

// why: the real cost of a password takes most of a second, and password.test.ts is its test, https://vitest.dev/api/vi.html#vi-mock
vi.mock("node:crypto", async (importOriginal) => {
  const original = await importOriginal<typeof Crypto>()
  const scrypt = (
    password: BinaryLike,
    salt: BinaryLike,
    length: number,
    _cost: unknown,
    done: (error: Error | null, key: Buffer) => void
  ) => original.scrypt(password, salt, length, { N: 2 }, done)
  return { ...original, scrypt }
})

let db: Db
beforeAll(async () => {
  ;({ db } = await createTestDb())
})

let count = 0
const password = "mat khau dai"
async function create(role: "owner" | "staff" = "staff") {
  count += 1
  const email = `u${count}@test.vn`
  const id = await createUser(db, { email, name: email, role, password })
  if (typeof id === "string") throw new Error(id)
  return { id, email }
}
async function open(email: string, typed = password) {
  const saved = await checkSignIn(db, email, typed)
  const token = saved && (await startSession(db, saved))
  if (!token) throw new Error("not signed in")
  return token
}
const row = async (id: number) =>
  (await listUsers(db)).find((one) => one.id === id)

test("an email is one account however it is typed", async () => {
  const { email } = await create()
  const typed = newAccountSchema.parse({
    email: ` ${email.toUpperCase()} `,
    name: "Khác",
    role: "staff",
    password,
  })
  expect(typed.email).toBe(email)
  expect(await createUser(db, typed)).toBe("email-taken")
})

test("the list never carries a password", async () => {
  const { id } = await create()
  expect(Object.keys((await row(id)) ?? {}).toSorted()).toEqual([
    "email",
    "id",
    "isLocked",
    "name",
    "role",
  ])
})

test("the list follows the Vietnamese alphabet", async () => {
  const names = ["An", "Ánh", "Ấn", "chu", "Dung", "Đức", "Em"]
  await Promise.all(
    names.map(async (name) => {
      const { id } = await create()
      await changeUser(db, id, { name })
    })
  )
  const listed = (await listUsers(db)).map(({ name }) => name)
  expect(listed.filter((name) => names.includes(name))).toEqual(names)
})

test("signing in needs the right password of an open account", async () => {
  const { id, email } = await create()
  expect(await checkSignIn(db, email, password)).toMatchObject({ id })
  const check = vi.mocked(passwords.checkPassword)
  check.mockClear()
  expect(await checkSignIn(db, email, "sai mat khau")).toBeUndefined()
  expect(check).toHaveBeenCalledTimes(1)
  expect(await checkSignIn(db, "la@test.vn", password)).toBeUndefined()
  expect(check).toHaveBeenCalledTimes(2)
  await changeUser(db, id, { isDisabled: true })
  expect(await checkSignIn(db, email, password)).toBeUndefined()
  expect(check).toHaveBeenCalledTimes(3)
})

test("a change touches only what it names", async () => {
  const { id } = await create()
  await changeUser(db, id, { isDisabled: true })
  expect(await changeUser(db, id, { name: "Lan" })).toBe("changed")
  expect(await row(id)).toMatchObject({
    name: "Lan",
    role: "staff",
    isLocked: true,
  })
  expect(await changeUser(db, 9999, { name: "Lan" })).toBe("missing")
})

test("a reset ends every session and the old password", async () => {
  const { id, email } = await create()
  const token = await open(email)
  expect(await resetPassword(db, id, "mat khau moi")).toBe("changed")
  expect(await findSession(db, token)).toBeUndefined()
  expect(await checkSignIn(db, email, password)).toBeUndefined()
  expect(await checkSignIn(db, email, "mat khau moi")).toMatchObject({ id })
  expect(await resetPassword(db, 9999, "mat khau moi")).toBe("missing")
})

test("changing your own password keeps only the session in use", async () => {
  const { id, email } = await create()
  const [here, there] = await Promise.all([open(email), open(email)])
  const change = (current: string) =>
    changePassword(db, id, { current, next: "mat khau moi", keepToken: here })
  expect(await change("sai mat khau")).toBe("wrong")
  expect(await findSession(db, there)).toBeDefined()
  expect(await change(password)).toBe("changed")
  expect(await findSession(db, here)).toBeDefined()
  expect(await findSession(db, there)).toBeUndefined()
  expect(await checkSignIn(db, email, "mat khau moi")).toMatchObject({ id })
})

test.each<[string, (id: number, token: string) => Promise<unknown>]>([
  ["locked", (id) => changeUser(db, id, { isDisabled: true })],
  ["signed out", (_, token) => endSession(db, token)],
])(
  "a password is not changed for somebody who was %s meanwhile",
  async (_, leave) => {
    const { id, email } = await create()
    const token = await open(email)
    vi.mocked(passwords.hashPassword).mockImplementationOnce(async () => {
      await leave(id, token)
      return "a hash that must not be saved"
    })
    const values = { current: password, next: "mat khau moi", keepToken: token }
    expect(await changePassword(db, id, values)).toBe("ended")
    await changeUser(db, id, { isDisabled: false })
    expect(await checkSignIn(db, email, password)).toMatchObject({ id })
  }
)

test("the last open owner stays an owner, also when two leave at once", async () => {
  const [a, b] = [await create("owner"), await create("owner")]
  const owners = async () =>
    (await listUsers(db)).filter((one) => one.role === "owner" && !one.isLocked)
      .length
  await Array.from({ length: 20 }).reduce<Promise<void>>(
    async (before, _, turn) => {
      await before
      const leave = turn % 2 ? { isDisabled: true } : { role: "staff" as const }
      const results = await Promise.all([
        changeUser(db, a.id, leave),
        changeUser(db, b.id, leave),
      ])
      expect(results.toSorted()).toEqual(["changed", "last-owner"])
      expect(await owners()).toBe(1)
      await db
        .update(user)
        .set({ role: "owner", disabledAt: null })
        .where(eq(user.id, a.id))
      await db
        .update(user)
        .set({ role: "owner", disabledAt: null })
        .where(eq(user.id, b.id))
    },
    Promise.resolve()
  )
  await changeUser(db, b.id, { role: "staff" })
  expect(await changeUser(db, a.id, { name: "Chủ" })).toBe("changed")
  expect(await db.$count(session, eq(session.userId, a.id))).toBe(0)
})
