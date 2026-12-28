import { eq, sql } from "drizzle-orm"
import { beforeAll, expect, test, vi } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { session, user } from "../schema.server.ts"
import {
  endSession,
  endSessions,
  findSession,
  startSession,
} from "../sessions.server.ts"
import { changeUser } from "../users.server.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let admin: Db
beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
})

let count = 0
async function person() {
  count += 1
  const values = {
    email: `s${count}@test.vn`,
    name: `Người ${count}`,
    role: "staff" as const,
    passwordHash: `hash ${count}`,
  }
  const [row] = await db.insert(user).values(values).returning({ id: user.id })
  if (!row) throw new Error("no user")
  return { ...values, ...row }
}
async function signedIn() {
  const saved = await person()
  const token = await startSession(db, saved)
  if (!token) throw new Error("no session")
  return { saved, token }
}

test("a session names its user until it ends", async () => {
  const { saved, token } = await signedIn()
  const { id, name, email, role } = saved
  expect(await findSession(db, token)).toEqual({ id, name, email, role })
  expect(await findSession(db, `${token}x`)).toBeUndefined()
  await endSession(db, token)
  expect(await findSession(db, token)).toBeUndefined()
})

test("endSessions deletes multiple tokens in one query and leaves others", async () => {
  const [a, b, c, keep] = await Promise.all([
    signedIn(),
    signedIn(),
    signedIn(),
    signedIn(),
  ])
  const query = vi.spyOn(db.$client, "query")
  try {
    await endSessions(db, [a.token, b.token, c.token])
    expect(query).toHaveBeenCalledTimes(1)
  } finally {
    query.mockRestore()
  }
  expect(await findSession(db, a.token)).toBeUndefined()
  expect(await findSession(db, b.token)).toBeUndefined()
  expect(await findSession(db, c.token)).toBeUndefined()
  expect(await findSession(db, keep.token)).toMatchObject({ id: keep.saved.id })
})

test("the database never holds the token", async () => {
  const { saved, token } = await signedIn()
  const [row] = await db
    .select()
    .from(session)
    .where(eq(session.userId, saved.id))
  expect(token).toHaveLength(43)
  expect(JSON.stringify(row)).not.toContain(token)
})

test("a session lasts seven days, and signing in clears the old ones", async () => {
  const { saved, token } = await signedIn()
  const { rows } = await db.execute(
    sql`select round(extract(epoch from expires_at - now()) / 86400)::int as days from session where user_id = ${saved.id}`
  )
  expect(rows).toEqual([{ days: 7 }])
  await admin
    .update(session)
    .set({ expiresAt: sql`now() - interval '1 second'` })
    .where(eq(session.userId, saved.id))
  expect(await findSession(db, token)).toBeUndefined()
  const other = await person()
  await startSession(db, other)
  expect(await db.$count(session, eq(session.userId, saved.id))).toBe(0)
  await startSession(db, saved)
  expect(await db.$count(session, eq(session.userId, saved.id))).toBe(1)
})

test("a locked user has no session and gets none", async () => {
  const { saved, token } = await signedIn()
  await changeUser(db, saved.id, { isDisabled: true })
  expect(await findSession(db, token)).toBeUndefined()
  expect(await startSession(db, saved)).toBeUndefined()
  expect(await db.$count(session, eq(session.userId, saved.id))).toBe(0)
  await changeUser(db, saved.id, { isDisabled: false })
  expect(await findSession(db, token)).toBeUndefined()
  expect(await startSession(db, saved)).toBeDefined()
})

test("a password that was replaced meanwhile opens no session", async () => {
  const saved = await person()
  let opening: Promise<string | undefined> = Promise.resolve(undefined)
  await admin.transaction(async (tx) => {
    await tx
      .update(user)
      .set({ passwordHash: "new" })
      .where(eq(user.id, saved.id))
    opening = startSession(db, saved)
    await expect
      .poll(async () => {
        const { rowCount } = await admin.execute(
          "select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'"
        )
        return rowCount
      })
      .toBe(1)
  })
  expect(await opening).toBeUndefined()
})
