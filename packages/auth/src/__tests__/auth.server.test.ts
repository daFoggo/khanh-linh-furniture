import type { BinaryLike } from "node:crypto"
import type * as Crypto from "node:crypto"

import { ApiError } from "@workspace/core/errors/api-error"
import { currentRequest } from "@workspace/core/request/log"
import { createDb } from "@workspace/db/client"
import type { Db } from "@workspace/db/client"
import { createTestDb } from "@workspace/db/testing"
import { endSession, findSession } from "@workspace/db/sessions"
import { changeUser, createUser } from "@workspace/db/users"
import { beforeAll, beforeEach, expect, test, vi } from "vite-plus/test"

import { createAuth } from "../auth.server"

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

test("20 wrong passwords from one address block different emails before querying", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { email } = await person()
  jar.sent.set("X-Address", "10.0.0.1")

  const filled = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      auth.signIn(`u${i}@test.vn`, "sai mat khau")
    )
  )
  expect(filled).toEqual(Array(20).fill("rejected"))

  const query = vi.spyOn(db.$client, "query")
  try {
    expect(await auth.signIn(email, password)).toBe("blocked")
    jar.sent.set("X-Address", "::ffff:10.0.0.1")
    expect(await auth.signIn(email, password)).toBe("blocked")
    expect(query).not.toHaveBeenCalled()
  } finally {
    query.mockRestore()
  }

  jar.sent.set("X-Address", "10.0.0.2")
  expect(await auth.signIn(email, password)).toBe("done")
}, 30_000)

test("a right password after 19 wrong ones succeeds and does not clear the address count", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { email } = await person()
  jar.sent.set("X-Address", "10.0.0.3")

  const filled = await Promise.all(
    Array.from({ length: 19 }, (_, i) =>
      auth.signIn(`r${i}@test.vn`, "sai mat khau")
    )
  )
  expect(filled).toEqual(Array(19).fill("rejected"))

  expect(await auth.signIn(email, password)).toBe("done")
  expect(await auth.signIn("r19@test.vn", "sai mat khau")).toBe("rejected")
  expect(await auth.signIn(email, password)).toBe("blocked")
}, 30_000)

test("refused tries from an email limit do not take slots from the address limit", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  jar.sent.set("X-Address", "10.0.0.4")

  const emailFill = await Promise.all(
    Array.from({ length: 5 }, () =>
      auth.signIn("locked-email@test.vn", "sai mat khau")
    )
  )
  expect(emailFill).toEqual(Array(5).fill("rejected"))

  for (let i = 0; i < 10; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- refused tries must not consume address slots
    expect(await auth.signIn("locked-email@test.vn", "sai mat khau")).toBe(
      "blocked"
    )
  }
  const rest = await Promise.all(
    Array.from({ length: 15 }, (_, i) =>
      auth.signIn(`other${i}@test.vn`, "sai mat khau")
    )
  )
  expect(rest).toEqual(Array(15).fill("rejected"))
  expect(await auth.signIn("other-final@test.vn", "sai mat khau")).toBe(
    "blocked"
  )
}, 30_000)

test("refused tries from an address limit do not take slots from the email limit", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  jar.sent.set("X-Address", "10.0.0.5")

  const filled = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      auth.signIn(`fill${i}@test.vn`, "sai mat khau")
    )
  )
  expect(filled).toEqual(Array(20).fill("rejected"))
  expect(await auth.signIn("fresh@test.vn", "sai mat khau")).toBe("blocked")

  vi.useFakeTimers({ toFake: ["Date"] })
  try {
    vi.advanceTimersByTime(15 * 60_000)
    const afterExpiry = await Promise.all(
      Array.from({ length: 6 }, () =>
        auth.signIn("fresh@test.vn", "sai mat khau")
      )
    )
    expect(afterExpiry.toSorted()).toEqual([
      "blocked",
      ...Array(5).fill("rejected"),
    ])
  } finally {
    vi.useRealTimers()
  }
}, 30_000)

test("IPv6 addresses share one /64 limit across forms", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { email } = await person()

  const filled = await Promise.all(
    Array.from({ length: 20 }, (_, i) => {
      jar.sent.set("X-Address", `2001:db8:abcd:1::${(i + 1).toString(16)}`)
      return auth.signIn(`v6-${i}@test.vn`, "sai mat khau")
    })
  )
  expect(filled).toEqual(Array(20).fill("rejected"))

  jar.sent.set("X-Address", "2001:0DB8:ABCD:0001::9999")
  expect(await auth.signIn(email, password)).toBe("blocked")

  jar.sent.set("X-Address", "2001:db8:abcd:2::1")
  expect(await auth.signIn(email, password)).toBe("done")
}, 30_000)

test("60 wrong passwords from many /64 blocks of one /48 block it, and say so once", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { email } = await person()
  const log = captureAuthLines()
  const wrongFrom = (block: number) => {
    jar.sent.set("X-Address", `2001:db8:beef:${block.toString(16)}::1`)
    return auth.signIn(`v48-${block}@test.vn`, "sai mat khau")
  }
  try {
    const blocks = Array.from({ length: 59 }, (_, i) => i)
    for (let from = 0; from < 59; from += 20) {
      // oxlint-disable-next-line no-await-in-loop -- all at once would fill the queue of the hashing
      const answers = await Promise.all(
        blocks.slice(from, from + 20).map(wrongFrom)
      )
      expect(new Set(answers)).toEqual(new Set(["rejected"]))
    }
    expect(await auth.signIn(email, password)).toBe("done")
    log.clear()
    expect(await wrongFrom(59)).toBe("rejected")
    expect(log.lines().map((line) => line.event)).toEqual([
      "sign-in-failed",
      "sign-in-blocked",
    ])

    log.clear()
    const query = vi.spyOn(db.$client, "query")
    try {
      expect(await wrongFrom(60)).toBe("blocked")
      expect(query).not.toHaveBeenCalled()
    } finally {
      query.mockRestore()
    }
    expect(log.lines()).toEqual([])

    jar.sent.set("X-Address", "2001:db8:bef0::1")
    expect(await auth.signIn(email, password)).toBe("done")
  } finally {
    log.restore()
  }
}, 60_000)

test("requests without an address header skip the address limit", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })

  const first = await Promise.all(
    Array.from({ length: 13 }, (_, i) => {
      jar.sent.delete("X-Address")
      return auth.signIn(`noip-${i}@test.vn`, "sai mat khau")
    })
  )
  const second = await Promise.all(
    Array.from({ length: 12 }, (_, i) => {
      jar.sent.set("X-Address", "   ")
      return auth.signIn(`noip-${i + 13}@test.vn`, "sai mat khau")
    })
  )
  expect([...first, ...second]).toEqual(Array(25).fill("rejected"))

  jar.sent.delete("X-Address")
  const sameEmail = await Promise.all(
    Array.from({ length: 6 }, () =>
      auth.signIn("same-noip@test.vn", "sai mat khau")
    )
  )
  expect(sameEmail.toSorted()).toEqual([
    "blocked",
    ...Array(5).fill("rejected"),
  ])
}, 30_000)

test("25 concurrent wrong tries from one address query at most 20 times", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  jar.sent.set("X-Address", "10.0.0.9")

  const query = vi.spyOn(db.$client, "query")
  try {
    const results = await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        auth.signIn(`burst-${i}@test.vn`, "sai mat khau")
      )
    )
    expect(results.filter((result) => result === "rejected")).toHaveLength(20)
    expect(results.filter((result) => result === "blocked")).toHaveLength(5)
    expect(query.mock.calls.length).toBeLessThanOrEqual(20)
  } finally {
    query.mockRestore()
  }
}, 30_000)

function captureAuthLines() {
  const spy = vi.spyOn(console, "error").mockReturnValue()
  return {
    spy,
    lines: () => spy.mock.calls.map(([line]) => JSON.parse(String(line))),
    printed: () => spy.mock.calls.join("\n"),
    clear: () => spy.mockClear(),
    restore: () => spy.mockRestore(),
  }
}

const inLoggedRequest = <T>(id: string, run: () => Promise<T>) =>
  currentRequest.run({ id, request: jar.request }, run)

test("sign-in logs failures, one block on email limit, and success without secrets", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { id, email } = await person()
  const log = captureAuthLines()
  try {
    jar.sent.set("X-Address", "1.2.3.4")
    const firstFour = await inLoggedRequest("req-email", () =>
      Promise.all(
        Array.from({ length: 4 }, () => auth.signIn(email, "sai mat khau"))
      )
    )
    expect(firstFour).toEqual(Array(4).fill("rejected"))
    expect(log.lines()).toEqual(
      Array.from({ length: 4 }, () => ({
        time: expect.any(String),
        requestId: "req-email",
        kind: "auth",
        event: "sign-in-failed",
        address: "1.2.3.4",
      }))
    )

    log.clear()
    expect(
      await inLoggedRequest("req-email-5", () =>
        auth.signIn(email, "sai mat khau")
      )
    ).toBe("rejected")
    expect(log.lines()).toEqual([
      {
        time: expect.any(String),
        requestId: "req-email-5",
        kind: "auth",
        event: "sign-in-failed",
        address: "1.2.3.4",
      },
      {
        time: expect.any(String),
        requestId: "req-email-5",
        kind: "auth",
        event: "sign-in-blocked",
        address: "1.2.3.4",
      },
    ])

    log.clear()
    expect(await auth.signIn(email, "sai mat khau")).toBe("blocked")
    expect(await auth.signIn(email, password)).toBe("blocked")
    expect(log.lines()).toEqual([])

    jar.sent.set("X-Address", "5.6.7.8")
    expect(
      await inLoggedRequest("req-ok", () => auth.signIn(email, password))
    ).toBe("done")
    const token = onlyCookie().value
    expect(log.lines()).toEqual([
      {
        time: expect.any(String),
        requestId: "req-ok",
        kind: "auth",
        event: "signed-in",
        address: "5.6.7.8",
        account: id,
      },
    ])
    expect(log.printed()).not.toContain(email)
    expect(log.printed()).not.toContain(password)
    expect(log.printed()).not.toContain(token)
  } finally {
    log.restore()
  }
}, 30_000)

test("sign-in logs sign-in-blocked once when the address limit fills", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  jar.sent.set("X-Address", "10.0.0.10")
  const log = captureAuthLines()
  try {
    await inLoggedRequest("req-ip-19", () =>
      Promise.all(
        Array.from({ length: 19 }, (_, i) =>
          auth.signIn(`logip-${i}@test.vn`, "sai mat khau")
        )
      )
    )
    expect(
      log.lines().filter((line) => line.event === "sign-in-blocked")
    ).toEqual([])

    log.clear()
    expect(
      await inLoggedRequest("req-ip-20", () =>
        auth.signIn("logip-19@test.vn", "sai mat khau")
      )
    ).toBe("rejected")
    expect(log.lines()).toEqual([
      {
        time: expect.any(String),
        requestId: "req-ip-20",
        kind: "auth",
        event: "sign-in-failed",
        address: "10.0.0.10",
      },
      {
        time: expect.any(String),
        requestId: "req-ip-20",
        kind: "auth",
        event: "sign-in-blocked",
        address: "10.0.0.10",
      },
    ])

    log.clear()
    expect(
      await inLoggedRequest("req-ip-21", () =>
        auth.signIn("logip-20@test.vn", "sai mat khau")
      )
    ).toBe("blocked")
    expect(log.lines()).toEqual([])
  } finally {
    log.restore()
  }
}, 30_000)

test("auth logs omit address when missing and write nothing on database outage", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const log = captureAuthLines()
  try {
    jar.sent.delete("X-Address")
    expect(
      await inLoggedRequest("req-noaddr", () =>
        auth.signIn("nobody@test.vn", "sai mat khau")
      )
    ).toBe("rejected")
    expect(log.lines()).toHaveLength(1)
    expect(log.lines()[0]).toMatchObject({
      requestId: "req-noaddr",
      kind: "auth",
      event: "sign-in-failed",
    })
    expect("address" in log.lines()[0]).toBe(false)

    log.clear()
    const offlineAuth = createAuth({
      db: createDb("postgres://nobody@localhost:1/none"),
      appUrl,
    })
    await expect(
      inLoggedRequest("req-down", () =>
        offlineAuth.signIn("a@test.vn", password)
      )
    ).rejects.toMatchObject({ status: 503 })
    expect(log.lines()).toEqual([])
  } finally {
    log.restore()
  }
}, 30_000)

test("changePassword logs password-changed only on success, and auth.log handles optional address", async () => {
  const auth = createAuth({ db, appUrl, clientIpHeader: "X-Address" })
  const { id, email } = await person()
  await auth.signIn(email, password)
  const token = onlyCookie().value
  const log = captureAuthLines()
  try {
    jar.sent.set("X-Address", "1.2.3.4")
    expect(
      await inLoggedRequest("req-pw-wrong", () =>
        auth.changePassword(id, "sai mat khau", "mat khau moi")
      )
    ).toBe("rejected")
    expect(log.lines()).toEqual([])

    expect(
      await inLoggedRequest("req-pw-ok", () =>
        auth.changePassword(id, password, "mat khau moi")
      )
    ).toBe("changed")
    expect(log.lines()).toEqual([
      {
        time: expect.any(String),
        requestId: "req-pw-ok",
        kind: "auth",
        event: "password-changed",
        address: "1.2.3.4",
        actor: id,
        account: id,
      },
    ])
    expect(log.printed()).not.toContain(password)
    expect(log.printed()).not.toContain("mat khau moi")
    expect(log.printed()).not.toContain(token)

    await endSession(db, token)
    log.clear()
    expect(
      await inLoggedRequest("req-pw-ended", () =>
        auth.changePassword(id, "mat khau moi", "mat khau khac")
      )
    ).toBe("ended")
    expect(log.lines()).toEqual([])

    await inLoggedRequest("req-direct", async () => {
      auth.log("account-created", { actor: 1, account: 2 })
      jar.sent.delete("X-Address")
      auth.log("account-locked", { actor: 1, account: 2 })
    })
    expect(log.lines()).toEqual([
      {
        time: expect.any(String),
        requestId: "req-direct",
        kind: "auth",
        event: "account-created",
        address: "1.2.3.4",
        actor: 1,
        account: 2,
      },
      {
        time: expect.any(String),
        requestId: "req-direct",
        kind: "auth",
        event: "account-locked",
        actor: 1,
        account: 2,
      },
    ])
  } finally {
    log.restore()
  }
}, 30_000)
