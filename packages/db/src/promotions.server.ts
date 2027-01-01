import {
  and,
  desc,
  DrizzleQueryError,
  eq,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm"
import { DatabaseError } from "pg"

import type { Db, Tx } from "./client.server.ts"
import { type Promotion, promotionSchema } from "./content.ts"
import {
  createWithHistory,
  readRevision,
  type Save,
  saveWithHistory,
} from "./history.server.ts"
import {
  category,
  product,
  promotion,
  promotionProduct,
} from "./schema.server.ts"
import { productCode } from "./shop.ts"

type Target = Pick<Save, "id" | "version">

export type PromotionStatus = "hidden" | "active" | "upcoming" | "ended"

const vietnamDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
})

export const vietnamToday = (now: Date = new Date()) => vietnamDay.format(now)

export const promotionStatus = (
  {
    isHidden,
    startsOn,
    endsOn,
  }: { isHidden: boolean; startsOn: string; endsOn: string },
  today: string
): PromotionStatus => {
  if (isHidden) return "hidden"
  if (today < startsOn) return "upcoming"
  if (today > endsOn) return "ended"
  return "active"
}

const isMissingProduct = (error: unknown) =>
  error instanceof DrizzleQueryError &&
  error.cause instanceof DatabaseError &&
  error.cause.constraint === "promotion_product_product_id_product_id_fk"

const dedupIds = (ids: number[]) => [...new Set(ids)]

const replaceProducts = async (
  tx: Tx,
  promotionId: number,
  productIds: number[]
) => {
  await tx
    .delete(promotionProduct)
    .where(eq(promotionProduct.promotionId, promotionId))
  if (productIds.length > 0) {
    await tx
      .insert(promotionProduct)
      .values(productIds.map((productId) => ({ promotionId, productId })))
  }
}

export async function listPromotions(db: Db, now: Date = new Date()) {
  const today = vietnamToday(now)
  const [rows, items] = await Promise.all([
    db
      .select({
        id: promotion.id,
        name: promotion.name,
        percent: promotion.percent,
        startsOn: promotion.startsOn,
        endsOn: promotion.endsOn,
        isHidden: sql<boolean>`${promotion.hiddenAt} is not null`,
        version: promotion.version,
      })
      .from(promotion)
      .orderBy(desc(promotion.startsOn), desc(promotion.id)),
    db
      .select({
        promotionId: promotionProduct.promotionId,
        productId: promotionProduct.productId,
      })
      .from(promotionProduct)
      .orderBy(promotionProduct.promotionId, promotionProduct.productId),
  ])
  const byPromotion = new Map<number, number[]>()
  for (const item of items) {
    const list = byPromotion.get(item.promotionId)
    if (list) list.push(item.productId)
    else byPromotion.set(item.promotionId, [item.productId])
  }
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    percent: row.percent,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    isHidden: row.isHidden,
    version: row.version,
    status: promotionStatus(row, today),
    productIds: byPromotion.get(row.id) ?? [],
  }))
}

export const listPromotionProducts = async (db: Db) => {
  const rows = await db
    .select({
      id: product.id,
      name: product.name,
      categoryName: category.name,
      isPublished: sql<boolean>`${product.publishedAt} is not null`,
      isHidden: sql<boolean>`${product.hiddenAt} is not null`,
    })
    .from(product)
    .innerJoin(category, eq(category.id, product.categoryId))
    .orderBy(category.position, product.position, product.id)
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    categoryName: row.categoryName,
    isPublished: row.isPublished,
    isHidden: row.isHidden,
    code: productCode(row.id),
  }))
}

export async function createPromotion(
  db: Db | Tx,
  values: Promotion,
  userId: number | null
) {
  const data = { ...values, productIds: dedupIds(values.productIds) }
  try {
    return await createWithHistory(db, "promotion", userId, async (tx) => {
      const { productIds, ...columns } = data
      const [row] = await tx
        .insert(promotion)
        .values(columns)
        .returning({ id: promotion.id })
      if (!row) throw new Error("the promotion was not added")
      if (productIds.length > 0) {
        await tx.insert(promotionProduct).values(
          productIds.map((productId) => ({
            promotionId: row.id,
            productId,
          }))
        )
      }
      return { id: row.id, data }
    })
  } catch (error) {
    if (isMissingProduct(error)) return "missing-product" as const
    throw error
  }
}

async function write(db: Db, save: Save, values: Promotion) {
  const data = { ...values, productIds: dedupIds(values.productIds) }
  try {
    return await saveWithHistory(
      db,
      { entity: "promotion", ...save },
      async (tx) => {
        const { productIds, ...columns } = data
        await tx.update(promotion).set(columns).where(eq(promotion.id, save.id))
        await replaceProducts(tx, save.id, productIds)
        return { data }
      }
    )
  } catch (error) {
    if (isMissingProduct(error)) return "missing-product" as const
    throw error
  }
}

export const savePromotion = (
  db: Db,
  target: Target,
  values: Promotion,
  userId: number | null
) => write(db, { ...target, userId, action: "saved" }, values)

export const setPromotionHidden = (
  db: Db,
  { id, version, isHidden }: Target & { isHidden: boolean },
  userId: number | null
) =>
  saveWithHistory<"unchanged">(
    db,
    {
      entity: "promotion",
      id,
      version,
      userId,
      action: isHidden ? "hidden" : "shown",
    },
    async (tx) => {
      const [row] = await tx
        .update(promotion)
        .set({ hiddenAt: isHidden ? sql`now()` : null })
        .where(
          and(
            eq(promotion.id, id),
            isHidden
              ? isNull(promotion.hiddenAt)
              : isNotNull(promotion.hiddenAt)
          )
        )
        .returning({
          name: promotion.name,
          percent: promotion.percent,
          startsOn: promotion.startsOn,
          endsOn: promotion.endsOn,
        })
      if (!row) return { refused: "unchanged" }
      const products = await tx
        .select({ productId: promotionProduct.productId })
        .from(promotionProduct)
        .where(eq(promotionProduct.promotionId, id))
        .orderBy(promotionProduct.productId)
      return {
        data: {
          ...row,
          productIds: products.map((item) => item.productId),
        },
      }
    }
  )

export async function restorePromotion(
  db: Db,
  { id, version, from }: Target & { from: number },
  userId: number | null
) {
  const saved = promotionSchema.safeParse(
    await readRevision(db, "promotion", id, from)
  )
  if (!saved.success) return "unreadable" as const
  return write(db, { id, version, userId, action: "restored" }, saved.data)
}
