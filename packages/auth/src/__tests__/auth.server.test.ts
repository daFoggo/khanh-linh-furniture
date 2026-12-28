import { ApiError } from "@workspace/core/errors/api-error"
import { createDb } from "@workspace/db/client"
import type { Db } from "@workspace/db/client"
import { createTestDb } from "@workspace/db/testing"
import { endSession, findSession } from "@workspace/db/sessions"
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
  getCookies: () => Object.fromEntries(jar.cookies),
  setCookie: (name: string, value: string, options: unknown) => {
    jar.cookies.set(name, value)
    jar.options.set(name, options)
  },
  deleteCookie: (name: string) => jar.cookies.delete(name),
  setResponseHeader: (name: string, value: string) =>
    jar.headers.set(name, value),
}))

const appUrl = "https://app.test"
const cookiePrefix = "__Host-session"
const password = "mat khau dai"
let db: Db
let count = 0

function onlyCookie() {
  const entries = [...jar.cookies.entries()]
  expect(entries).toHaveLength(1)
  const [first] = entries
  if (!first) throw new Error("no cookie")
  return { name: first[0], value: first[1] }
}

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
  const first = onlyCookie()
  expect(first.name).toMatch(new RegExp(`^${cookiePrefix}(-[0-9a-f]{12})?$`))
  expect(jar.options.get(first.name)).toEqual({
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 604_800,
  })
  expect(await auth.load()).toMatchObject({ id, email })
  expect(jar.headers.get("Cache-Control")).toBe("private, no-store")

  await auth.signOut()
  expect(jar.cookies.size).toBe(0)
  jar.cookies.set(first.name, first.value)
  nextRequest()
  expect(auth.hasEnded()).toBe(false)
  expect(await auth.load()).toBeNull()
  expect(auth.hasEnded()).toBe(true)
  expect(jar.cookies.has(first.name)).toBe(true)
  auth.clearEnded()
  expect(jar.cookies.has(first.name)).toBe(false)
  nextRequest()
  expect(await auth.load()).toBeNull()
  expect(auth.hasEnded()).toBe(false)
})

test("a live cookie wins over another live cookie and over a dead cookie without marking ended", async () => {
  const auth = createAuth({ db, appUrl })
  const firstPerson = await person()
  const secondPerson = await person()

  await auth.signIn(firstPerson.email, password)
  const dead = onlyCookie()
  await endSession(db, dead.value)

  jar.cookies.clear()
  nextRequest()
  await auth.signIn(firstPerson.email, password)
  const liveFirst = onlyCookie()

  jar.cookies.clear()
  nextRequest()
  await auth.signIn(secondPerson.email, password)
  const liveSecond = onlyCookie()

  jar.cookies.clear()
  jar.cookies.set(dead.name, dead.value)
  jar.cookies.set(liveFirst.name, liveFirst.value)
  jar.cookies.set(liveSecond.name, liveSecond.value)
  nextRequest()
  expect(await auth.load()).toMatchObject({ id: firstPerson.id })
  expect(auth.hasEnded()).toBe(false)
  expect(jar.cookies.has(dead.name)).toBe(true)

  jar.cookies.clear()
  jar.cookies.set(liveSecond.name, liveSecond.value)
  jar.cookies.set(liveFirst.name, liveFirst.value)
  nextRequest()
  expect(await auth.load()).toMatchObject({ id: secondPerson.id })
  expect(auth.hasEnded()).toBe(false)
})

test("signing out ends every session carried by cookies in one query, capped at the limit", async () => {
  const auth = createAuth({ db, appUrl })
  const saved: { name: string; value: string }[] = []
  for (let index = 0; index < 7; index += 1) {
    jar.cookies.clear()
    nextRequest()
    // oxlint-disable-next-line no-await-in-loop -- creating distinct sessions sequentially
    const user = await person()
    // oxlint-disable-next-line no-await-in-loop -- signing in sequentially
    await auth.signIn(user.email, password)
    saved.push(onlyCookie())
  }
  jar.cookies.clear()
  for (const cookie of saved) jar.cookies.set(cookie.name, cookie.value)
  nextRequest()

  const query = vi.spyOn(db.$client, "query")
  try {
    await auth.signOut()
    expect(query).toHaveBeenCalledTimes(1)
  } finally {
    query.mockRestore()
  }

  for (const cookie of saved.slice(0, 5)) {
    // oxlint-disable-next-line no-await-in-loop -- verifying ended sessions
    expect(await findSession(db, cookie.value)).toBeUndefined()
    expect(jar.cookies.has(cookie.name)).toBe(false)
  }
  for (const cookie of saved.slice(5)) {
    // oxlint-disable-next-line no-await-in-loop -- verifying sessions past the cookie limit were not touched
    expect(await findSession(db, cookie.value)).toBeDefined()
  }
})

test("a late request with an old dead cookie never deletes a new sign-in cookie", async () => {
  const auth = createAuth({ db, appUrl })
  const { id, email } = await person()
  await auth.signIn(email, password)
  const first = onlyCookie()
  await endSession(db, first.value)

  nextRequest()
  const staleRequest = jar.request
  const stale = auth.load()
  nextRequest()
  expect(await auth.signIn(email, password)).toBe("done")
  const second = onlyCookie()
  expect(second.name).not.toBe(first.name)
  expect(await stale).toBeNull()
  const afterSignIn = jar.request
  jar.request = staleRequest
  auth.clearEnded()
  jar.request = afterSignIn
  expect(jar.cookies.get(second.name)).toBe(second.value)
  expect(jar.cookies.has(first.name)).toBe(false)

  nextRequest()
  expect(await auth.load()).toMatchObject({ id, email })
})

test("signing in over an existing session ends the previous one in Postgres", async () => {
  const auth = createAuth({ db, appUrl })
  const firstPerson = await person()
  const secondPerson = await person()
  await auth.signIn(firstPerson.email, password)
  const first = onlyCookie()
  expect(await findSession(db, first.value)).toMatchObject({
    id: firstPerson.id,
  })

  nextRequest()
  expect(await auth.signIn(secondPerson.email, password)).toBe("done")
  expect(await findSession(db, first.value)).toBeUndefined()
  const second = onlyCookie()
  expect(second.name).not.toBe(first.name)
  nextRequest()
  expect(await auth.load()).toMatchObject({ id: secondPerson.id })
})

test("on http the cookie has no name that browsers refuse", async () => {
  const auth = createAuth({ db, appUrl: "http://localhost:3000" })
  const { email } = await person()
  await auth.signIn(email, password)
  const created = onlyCookie()
  expect(created.name).toMatch(/^session(-[0-9a-f]{12})?$/)
  expect(jar.options.get(created.name)).toMatchObject({ secure: false })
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
  jar.cookies.set(cookiePrefix, "token")
  expect(await auth.load()).toBe("unavailable")
  await expect(auth.signOut()).rejects.toMatchObject({ status: 503 })
  expect(jar.cookies.get(cookiePrefix)).toBe("token")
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
  const ended = onlyCookie()
  await endSession(db, ended.value)
  expect(await auth.changePassword(id, password, "mat khau moi")).toBe("ended")
  expect(auth.hasEnded()).toBe(true)
  auth.clearEnded()
  expect(jar.cookies.has(ended.name)).toBe(false)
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
