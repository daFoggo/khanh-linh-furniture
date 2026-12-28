import { createHash, randomBytes } from "node:crypto"

import { and, eq, gt, isNull, lt, sql } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import { session, user } from "./schema.server.ts"
import type { User } from "./user.ts"

export const sessionDays = 7

export const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex")

export const startSession = (
  db: Db,
  { id, passwordHash }: { id: number; passwordHash: string }
) =>
  db.transaction(async (tx) => {
    const [active] = await tx
      .select({ id: user.id })
      .from(user)
      .where(
        and(
          eq(user.id, id),
          eq(user.passwordHash, passwordHash),
          isNull(user.disabledAt)
        )
      )
      .for("share")
    if (!active) return undefined
    await tx
      .delete(session)
      .where(and(eq(session.userId, id), lt(session.expiresAt, sql`now()`)))
    const token = randomBytes(32).toString("base64url")
    await tx.insert(session).values({
      tokenHash: hashToken(token),
      userId: id,
      expiresAt: sql`now() + make_interval(days => ${sessionDays})`,
    })
    return token
  })

export async function findSession(
  db: Db,
  token: string
): Promise<User | undefined> {
  const [found] = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    })
    .from(session)
    .innerJoin(user, eq(user.id, session.userId))
    .where(
      and(
        eq(session.tokenHash, hashToken(token)),
        gt(session.expiresAt, sql`now()`),
        isNull(user.disabledAt)
      )
    )
  return found
}

export async function endSession(db: Db, token: string) {
  await db.delete(session).where(eq(session.tokenHash, hashToken(token)))
}
