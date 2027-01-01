import { and, eq, isNotNull, isNull, sql } from "drizzle-orm"

import type { Db, Tx } from "./client.server.ts"
import { type Showroom, showroomSchema } from "./content.ts"
import {
  createWithHistory,
  readRevision,
  type Save,
  saveWithHistory,
} from "./history.server.ts"
import { showroom } from "./schema.server.ts"

type Target = Pick<Save, "id" | "version">

export const listShowrooms = (db: Db) =>
  db
    .select({
      id: showroom.id,
      name: showroom.name,
      address: showroom.address,
      isHidden: sql<boolean>`${showroom.hiddenAt} is not null`,
      version: showroom.version,
    })
    .from(showroom)
    .orderBy(showroom.position, showroom.id)

export const createShowroom = (
  db: Db | Tx,
  values: Showroom,
  userId: number | null
) =>
  createWithHistory(db, "showroom", userId, async (tx) => {
    const [row] = await tx
      .insert(showroom)
      .values({
        ...values,
        position: sql`(select coalesce(max(position), -1) + 1 from showroom)`,
      })
      .returning({ id: showroom.id })
    if (!row) throw new Error("the showroom was not added")
    return { id: row.id, data: values }
  })

const write = (db: Db, save: Save, values: Showroom) =>
  saveWithHistory(db, { entity: "showroom", ...save }, async (tx) => {
    await tx.update(showroom).set(values).where(eq(showroom.id, save.id))
    return { data: values }
  })

export const saveShowroom = (
  db: Db,
  target: Target,
  values: Showroom,
  userId: number | null
) => write(db, { ...target, userId, action: "saved" }, values)

export const setShowroomHidden = (
  db: Db,
  { id, version, isHidden }: Target & { isHidden: boolean },
  userId: number | null
) =>
  saveWithHistory<"unchanged">(
    db,
    {
      entity: "showroom",
      id,
      version,
      userId,
      action: isHidden ? "hidden" : "shown",
    },
    async (tx) => {
      const [data] = await tx
        .update(showroom)
        .set({ hiddenAt: isHidden ? sql`now()` : null })
        .where(
          and(
            eq(showroom.id, id),
            isHidden ? isNull(showroom.hiddenAt) : isNotNull(showroom.hiddenAt)
          )
        )
        .returning({ name: showroom.name, address: showroom.address })
      return data ? { data } : { refused: "unchanged" }
    }
  )

export async function restoreShowroom(
  db: Db,
  { id, version, from }: Target & { from: number },
  userId: number | null
) {
  const saved = showroomSchema.safeParse(
    await readRevision(db, "showroom", id, from)
  )
  if (!saved.success) return "unreadable"
  return write(db, { id, version, userId, action: "restored" }, saved.data)
}

export const moveShowroom = (db: Db, id: number, direction: "up" | "down") =>
  db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext('showroom order'))`
    )
    const rows = await tx
      .select({ id: showroom.id })
      .from(showroom)
      .orderBy(showroom.position, showroom.id)
    const ids = rows.map((row) => row.id)
    const from = ids.indexOf(id)
    const to = direction === "up" ? from - 1 : from + 1
    const other = ids[to]
    if (from === -1 || other === undefined) return
    ids[from] = other
    ids[to] = id
    await tx.execute(
      sql`update showroom set position = place.at - 1 from unnest(${sql.param(ids)}::int[]) with ordinality as place(id, at) where showroom.id = place.id and showroom.position <> place.at - 1`
    )
  })
