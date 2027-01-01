import { and, desc, eq } from "drizzle-orm"

import type { Db, Tx } from "./client.server.ts"
import type { Action, Entity, Revision } from "./history.ts"
import {
  faq,
  post,
  product,
  promotion,
  revision,
  room,
  setting,
  showroom,
  user,
} from "./schema.server.ts"

const tables = { product, room, promotion, faq, showroom, setting, post }

async function orUndone<T, R extends string>(
  db: Db | Tx,
  run: (tx: Tx, refuse: (answer: R) => never) => Promise<T>
) {
  const refused: { answer?: R } = {}
  try {
    return await db.transaction((tx) =>
      run(tx, (answer) => {
        refused.answer = answer
        return tx.rollback()
      })
    )
  } catch (error) {
    if (refused.answer !== undefined) return refused.answer
    throw error
  }
}

export const createWithHistory = <R extends string = never>(
  db: Db | Tx,
  entity: Entity,
  userId: number | null,
  create: (tx: Tx) => Promise<{ id: number; data: object } | { refused: R }>
) =>
  orUndone(db, async (tx, refuse: (answer: R) => never) => {
    const result = await create(tx)
    if ("refused" in result) return refuse(result.refused)
    const { id, data } = result
    await tx.insert(revision).values({
      entity,
      entityId: id,
      version: 1,
      action: "created",
      data,
      userId,
    })
    return id
  })

export type Save = {
  id: number
  version: number
  userId: number | null
  action: Action
}

export const saveWithHistory = <R extends string = never>(
  db: Db | Tx,
  { entity, id, version, userId, action }: Save & { entity: Entity },
  write: (tx: Tx) => Promise<{ data: object; action?: Action } | { refused: R }>
) =>
  orUndone(db, async (tx, refuse: (answer: R | "stale") => never) => {
    const table = tables[entity]
    const [row] = await tx
      .select({ id: table.id })
      .from(table)
      .where(and(eq(table.id, id), eq(table.version, version)))
      .for("update")
    if (!row) return refuse("stale")
    const result = await write(tx)
    if ("refused" in result) return refuse(result.refused)
    const next = version + 1
    await tx.update(table).set({ version: next }).where(eq(table.id, id))
    await tx.insert(revision).values({
      entity,
      entityId: id,
      version: next,
      action: result.action ?? action,
      data: result.data,
      userId,
    })
    return next
  })

export const listRevisions = (
  db: Db,
  entity: Entity,
  id: number
): Promise<Revision[]> =>
  db
    .select({
      version: revision.version,
      action: revision.action,
      by: user.name,
      at: revision.createdAt,
    })
    .from(revision)
    .leftJoin(user, eq(user.id, revision.userId))
    .where(and(eq(revision.entity, entity), eq(revision.entityId, id)))
    .orderBy(desc(revision.version))

export async function readRevision(
  db: Db | Tx,
  entity: Entity,
  id: number,
  version: number
) {
  const [row] = await db
    .select({ data: revision.data })
    .from(revision)
    .where(
      and(
        eq(revision.entity, entity),
        eq(revision.entityId, id),
        eq(revision.version, version)
      )
    )
  return row?.data
}
