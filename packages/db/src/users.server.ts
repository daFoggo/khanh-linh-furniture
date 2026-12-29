import { randomBytes } from "node:crypto"

import { and, eq, exists, gt, isNull, ne, sql } from "drizzle-orm"
import type { z } from "zod/mini"

import type { Db } from "./client.server.ts"
import { checkPassword, hashPassword } from "./password.server.ts"
import { session, user } from "./schema.server.ts"
import { findSession, hashToken } from "./sessions.server.ts"
import type { newAccountSchema, Role } from "./user.ts"

export const listUsers = (db: Db) =>
  db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isLocked: sql<boolean>`${user.disabledAt} is not null`,
    })
    .from(user)
    .orderBy(sql`${user.name} collate "vi-x-icu"`, user.id)

export async function createUser(
  db: Db,
  { password, ...values }: z.output<typeof newAccountSchema>
) {
  const [row] = await db
    .insert(user)
    .values({ ...values, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: user.email })
    .returning({ id: user.id })
  return row?.id ?? "email-taken"
}

export const changeUser = (
  db: Db,
  id: number,
  {
    isDisabled,
    ...values
  }: { name?: string; role?: Role; isDisabled?: boolean }
) =>
  db.transaction(async (tx) => {
    const owners = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.role, "owner"), isNull(user.disabledAt)))
      .orderBy(user.id)
      .for("update")
    const isLeaving = isDisabled || values.role === "staff"
    if (isLeaving && owners.length === 1 && owners[0]?.id === id)
      return "last-owner"
    const [row] = await tx
      .update(user)
      .set({
        ...values,
        ...(isDisabled !== undefined && {
          disabledAt: isDisabled ? new Date() : null,
        }),
      })
      .where(eq(user.id, id))
      .returning({ id: user.id })
    if (!row) return "missing"
    if (isDisabled) await tx.delete(session).where(eq(session.userId, id))
    return "changed"
  })

export async function resetPassword(db: Db, id: number, password: string) {
  const passwordHash = await hashPassword(password)
  return db.transaction(async (tx) => {
    const [row] = await tx
      .update(user)
      .set({ passwordHash })
      .where(eq(user.id, id))
      .returning({ id: user.id })
    if (!row) return "missing"
    await tx.delete(session).where(eq(session.userId, id))
    return "changed"
  })
}

export async function changePassword(
  db: Db,
  id: number,
  {
    current,
    next,
    keepToken,
  }: { current: string; next: string; keepToken: string }
) {
  const [saved] = await db
    .select({ hash: user.passwordHash })
    .from(user)
    .where(eq(user.id, id))
  if (!(await checkPassword(current, saved?.hash)) || !saved) return "wrong"
  const passwordHash = await hashPassword(next)
  const tokenHash = hashToken(keepToken)
  const isChanged = await db.transaction(async (tx) => {
    const openSession = tx
      .select({ id: session.userId })
      .from(session)
      .where(
        and(
          eq(session.userId, id),
          eq(session.tokenHash, tokenHash),
          gt(session.expiresAt, sql`now()`)
        )
      )
    const [row] = await tx
      .update(user)
      .set({ passwordHash })
      .where(
        and(
          eq(user.id, id),
          eq(user.passwordHash, saved.hash),
          isNull(user.disabledAt),
          exists(openSession)
        )
      )
      .returning({ id: user.id })
    if (!row) return false
    await tx
      .delete(session)
      .where(and(eq(session.userId, id), ne(session.tokenHash, tokenHash)))
    return true
  })
  if (isChanged) return "changed"
  return (await findSession(db, keepToken)) ? "wrong" : "ended"
}

export async function checkSignIn(db: Db, email: string, password: string) {
  const [saved] = await db
    .select({ id: user.id, passwordHash: user.passwordHash })
    .from(user)
    .where(and(eq(user.email, email), isNull(user.disabledAt)))
  const isRight = await checkPassword(password, saved?.passwordHash)
  return isRight ? saved : undefined
}

export async function createOwner(db: Db, email: string) {
  const password = randomBytes(15).toString("base64url")
  const values = {
    role: "owner" as const,
    passwordHash: await hashPassword(password),
    disabledAt: null,
  }
  await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(user)
      .values({ ...values, email, name: email.split("@")[0] ?? email })
      .onConflictDoUpdate({ target: user.email, set: values })
      .returning({ id: user.id })
    if (row) await tx.delete(session).where(eq(session.userId, row.id))
  })
  return password
}
