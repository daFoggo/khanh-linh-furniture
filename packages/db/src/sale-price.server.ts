import { and, eq, isNull, max, type SQLWrapper, sql } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import { promotion, promotionProduct } from "./schema.server.ts"

export const discounts = (db: Db, now: Date) =>
  db
    .select({
      productId: promotionProduct.productId,
      percent: max(promotion.percent).as("percent"),
    })
    .from(promotionProduct)
    .innerJoin(promotion, eq(promotion.id, promotionProduct.promotionId))
    .where(
      and(
        isNull(promotion.hiddenAt),
        sql`(${now.toISOString()}::timestamptz at time zone 'Asia/Ho_Chi_Minh')::date between ${promotion.startsOn} and ${promotion.endsOn}`
      )
    )
    .groupBy(promotionProduct.productId)
    .as("discount")

export const salePrice = (price: SQLWrapper, percent: SQLWrapper) =>
  sql<number>`greatest(1000, ${price}::bigint * (100 - coalesce(${percent}, 0)) / 100000 * 1000)::int`
