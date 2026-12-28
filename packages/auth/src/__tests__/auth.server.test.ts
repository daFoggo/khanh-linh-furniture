import { ApiError } from "@workspace/core/errors/api-error"
import { createDb } from "@workspace/db/client"
import type { Db } from "@workspace/db/client"
import { createTestDb } from "@workspace/db/testing"
import { endSession } from "@workspace/db/sessions"
import { changeUser, createUser } from "@workspace/db/users"
import { beforeAll, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAuth } from "../auth.server"

const jar = vi.hoisted(() => ({
  request: new Request("https://app.test"),
  cookies: new Map<string, string>(),
  options: new Map<string, unknown>(),
  headers: new Map<string, string>(),
  sent: new Map<string, string>(),
}))
vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => jar.request,
  getRequestHeader: (name: string) => jar.sent.get(name),
  getCookie: (name: string) => jar.cookies.get(name),
  setCookie: (name: string, value: string, options: unknown) => {
    jar.cookies.set(name, value)
    jar.options.set(name, options)
  },
  deleteCookie: (name: string) => jar.cookies.delete(name),
  setResponseHeader: (name: string, value: string) =>
    jar.headers.set(name, value),
}))

const appUrl = "https://app.test"
const cookie = "__Host-session"
const password = "mat khau dai"
let db: Db
let count = 0

beforeAll(async () => {
  ;({ db } = await createTestDb())
})
beforeEach(() => {
  for (const part of [jar.cookies, jar.options, jar.headers, jar.sent])
    part.clear()
  nextRequest()
})

function nextRequest() {
  jar.request = new Request("https://app.test")
}

async function person() {
  count += 1
  const email = `a${count}@test.vn`
  const id = await createUser(db, {
    email,
    name: "Lan",
    role: "staff",
    password,
  })
  if (typeof id === "string") throw new Error(id)
  return { id, email }
}

test("signing in opens a session that signing out ends for good", async () => {
  const auth = createAuth({ db, appUrl })
  const { id, email } = await person()
  expect(await auth.signIn(email, password)).toBe("done")
  expect(jar.options.get(cookie)).toEqual({
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 604_800,
  })
  const copied = jar.cookies.get(cookie) ?? ""
  expect(await auth.load()).toMatchObject({ id, email })
  expect(jar.headers.get("Cache-Control")).toBe("private, no-store")

  await auth.signOut()
  expect(jar.cookies.has(cookie)).toBe(false)
  jar.cookies.set(cookie, copied)
  nextRequest()
  expect(auth.hasEnded()).toBe(false)
  expect(await auth.load()).toBeNull()
  expect(auth.hasEnded()).toBe(true)
})

test("on http the cookie has no name that browsers refuse", async () => {
  const auth = createAuth({ db, appUrl: "http://localhost:3000" })
  const { email } = await person()
  await auth.signIn(email, password)
  expect(jar.options.get("session")).toMatchObject({ secure: false })
})

test("a request asks the database once, and a guest never", async () => {
  const auth = createAuth({ db, appUrl })
  const { email } = await person()
  await auth.signIn(email, password)
  const query = vi.spyOn(db.$client, "query")
  await Promise.all([auth.load(), auth.load()])
  await auth.load()
  expect(query).toHaveBeenCalledTimes(1)
  nextRequest()
  await auth.load()
  expect(query).toHaveBeenCalledTimes(2)
  jar.cookies.clear()
  nextRequest()
  expect(await auth.load()).toBeNull()
  expect(query).toHaveBeenCalledTimes(2)
  query.mockRestore()
})

test("five wrong passwords block that email at that address, unknown emails too", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { email } = await person()
  jar.sent.set("X-Address", "1.1.1.1")
  const wrong = await Promise.all(
    Array.from({ length: 20 }, () => auth.signIn(email, "sai mat khau"))
  )
  expect(wrong.filter((result) => result === "rejected")).toHaveLength(5)
  expect(wrong.filter((result) => result === "blocked")).toHaveLength(15)
  expect(await auth.signIn(email, password)).toBe("blocked")
  jar.sent.set("X-Address", "2.2.2.2")
  expect(await auth.signIn(email, password)).toBe("done")

  const unknown = await Promise.all(
    Array.from({ length: 6 }, () => auth.signIn("la@test.vn", password))
  )
  expect(unknown.toSorted()).toEqual(["blocked", ...Array(5).fill("rejected")])
}, 30_000)

test("a right password starts the count again", async () => {
  const auth = createAuth({ db, appUrl })
  const { email } = await person()
  const wrong = () =>
    Promise.all(
      Array.from({ length: 4 }, () => auth.signIn(email, "sai mat khau"))
    )
  await wrong()
  expect(await auth.signIn(email, password)).toBe("done")
  expect(await wrong()).toEqual(Array(4).fill("rejected"))
  expect(await auth.signIn(email, password)).toBe("done")
}, 30_000)

test("a locked account is answered like a wrong password", async () => {
  const auth = createAuth({ db, appUrl })
  const { id, email } = await person()
  await changeUser(db, id, { isDisabled: true })
  expect(await auth.signIn(email, password)).toBe("rejected")
  expect(jar.cookies.size).toBe(0)
})

test("without a database nobody is signed out and no try counts", async () => {
  vi.spyOn(console, "error").mockReturnValue()
  const auth = createAuth({
    db: createDb("postgres://nobody@localhost:1/none"),
    appUrl,
  })
  jar.cookies.set(cookie, "token")
  expect(await auth.load()).toBe("unavailable")
  await expect(auth.signOut()).rejects.toMatchObject({ status: 503 })
  expect(jar.cookies.get(cookie)).toBe("token")
  const tries = await Promise.allSettled(
    Array.from({ length: 8 }, () => auth.signIn("a@test.vn", password))
  )
  expect(tries.slice(0, 5)).toEqual(
    Array.from({ length: 5 }, () => ({
      status: "rejected",
      reason: expect.any(ApiError),
    }))
  )
  await expect(auth.signIn("a@test.vn", password)).rejects.toMatchObject({
    status: 503,
  })
})

test("a password is not changed once the session has ended", async () => {
  const auth = createAuth({ db, appUrl })
  const { id, email } = await person()
  await auth.signIn(email, password)
  await endSession(db, jar.cookies.get(cookie) ?? "")
  expect(await auth.changePassword(id, password, "mat khau moi")).toBe("ended")
  expect(await auth.signIn(email, password)).toBe("done")
})

test("changing a password keeps this session, and has its own limit", async () => {
  const auth = createAuth({ db, appUrl })
  const { id, email } = await person()
  await auth.signIn(email, password)
  expect(await auth.changePassword(id, password, "mat khau moi")).toBe(
    "changed"
  )
  nextRequest()
  expect(await auth.load()).toMatchObject({ id })
  const wrong = await Promise.all(
    Array.from({ length: 6 }, () =>
      auth.changePassword(id, "sai mat khau", "mat khau khac")
    )
  )
  expect(wrong.toSorted()).toEqual(["blocked", ...Array(5).fill("rejected")])
  expect(await auth.signIn(email, "mat khau moi")).toBe("done")
}, 30_000)
