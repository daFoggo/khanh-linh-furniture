import { and, eq, isNotNull, isNull, sql } from "drizzle-orm"

import type { Db, Tx } from "./client.server.ts"
import { type Faq, faqSchema } from "./content.ts"
import {
  createWithHistory,
  readRevision,
  type Save,
  saveWithHistory,
} from "./history.server.ts"
import { faq } from "./schema.server.ts"

type Target = Pick<Save, "id" | "version">

export const listFaqs = (db: Db) =>
  db
    .select({
      id: faq.id,
      question: faq.question,
      answer: faq.answer,
      isHidden: sql<boolean>`${faq.hiddenAt} is not null`,
      version: faq.version,
    })
    .from(faq)
    .orderBy(faq.position, faq.id)

export const createFaq = (db: Db | Tx, values: Faq, userId: number | null) =>
  createWithHistory(db, "faq", userId, async (tx) => {
    const [row] = await tx
      .insert(faq)
      .values({
        ...values,
        position: sql`(select coalesce(max(position), -1) + 1 from faq)`,
      })
      .returning({ id: faq.id })
    if (!row) throw new Error("the question was not added")
    return { id: row.id, data: values }
  })

const write = (db: Db, save: Save, values: Faq) =>
  saveWithHistory(db, { entity: "faq", ...save }, async (tx) => {
    await tx.update(faq).set(values).where(eq(faq.id, save.id))
    return { data: values }
  })

export const saveFaq = (
  db: Db,
  target: Target,
  values: Faq,
  userId: number | null
) => write(db, { ...target, userId, action: "saved" }, values)

export const setFaqHidden = (
  db: Db,
  { id, version, isHidden }: Target & { isHidden: boolean },
  userId: number | null
) =>
  saveWithHistory<"unchanged">(
    db,
    {
      entity: "faq",
      id,
      version,
      userId,
      action: isHidden ? "hidden" : "shown",
    },
    async (tx) => {
      const [data] = await tx
        .update(faq)
        .set({ hiddenAt: isHidden ? sql`now()` : null })
        .where(
          and(
            eq(faq.id, id),
            isHidden ? isNull(faq.hiddenAt) : isNotNull(faq.hiddenAt)
          )
        )
        .returning({ question: faq.question, answer: faq.answer })
      return data ? { data } : { refused: "unchanged" }
    }
  )

export async function restoreFaq(
  db: Db,
  { id, version, from }: Target & { from: number },
  userId: number | null
) {
  const saved = faqSchema.safeParse(await readRevision(db, "faq", id, from))
  if (!saved.success) return "unreadable"
  return write(db, { id, version, userId, action: "restored" }, saved.data)
}

export const moveFaq = (db: Db, id: number, direction: "up" | "down") =>
  db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('faq order'))`)
    const rows = await tx
      .select({ id: faq.id })
      .from(faq)
      .orderBy(faq.position, faq.id)
    const ids = rows.map((row) => row.id)
    const from = ids.indexOf(id)
    const to = direction === "up" ? from - 1 : from + 1
    const other = ids[to]
    if (from === -1 || other === undefined) return
    ids[from] = other
    ids[to] = id
    await tx.execute(
      sql`update faq set position = place.at - 1 from unnest(${sql.param(ids)}::int[]) with ordinality as place(id, at) where faq.id = place.id and faq.position <> place.at - 1`
    )
  })
