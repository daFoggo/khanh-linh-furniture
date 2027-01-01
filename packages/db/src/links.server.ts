import { and, desc, eq, inArray, isNull, type SQL, sql } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import { discounts, salePrice } from "./sale-price.server.ts"
import {
  category,
  photo,
  post,
  product,
  room,
  roomProduct,
  variant,
} from "./schema.server.ts"
import { isShown, isShownPost } from "./shop.server.ts"

const mostLinks = 3

const photoColumns = {
  id: photo.id,
  width: photo.width,
  height: photo.height,
}

const listPostsWith = (db: Db, isWanted: SQL | undefined) => {
  const block = sql`jsonb_array_elements(${post.content} -> 'content') as block`
  const cards = db
    .select({ postId: post.id })
    .from(post)
    .crossJoinLateral(block)
    .innerJoin(
      product,
      sql`block ->> 'type' = 'productCard' and (block -> 'attrs' ->> 'productId')::int = ${product.id}`
    )
    .innerJoin(category, eq(category.id, product.categoryId))
    .where(and(isShownPost, isShown, isWanted))
  return db
    .select({
      slug: post.slug,
      title: post.title,
      cover: {
        ...photoColumns,
        alt: sql<string>`${post.coverAlt}`,
        focusX: post.coverFocusX,
        focusY: post.coverFocusY,
      },
    })
    .from(post)
    .innerJoin(photo, eq(photo.id, post.coverPhotoId))
    .where(inArray(post.id, cards))
    .orderBy(desc(post.publishedAt), desc(post.id))
    .limit(mostLinks)
}
export type PostLink = Awaited<ReturnType<typeof listPostsWith>>[number]

const listRoomsWith = (db: Db, productId: number) =>
  db
    .select({
      slug: room.slug,
      name: room.name,
      photo: {
        ...photoColumns,
        alt: room.alt,
        focusX: room.focusX,
        focusY: room.focusY,
      },
    })
    .from(roomProduct)
    .innerJoin(room, eq(room.id, roomProduct.roomId))
    .innerJoin(photo, eq(photo.id, room.photoId))
    .where(
      and(
        eq(roomProduct.productId, productId),
        eq(roomProduct.inPhoto, true),
        isNull(room.hiddenAt)
      )
    )
    .orderBy(room.position, room.id)
    .limit(mostLinks)
export type RoomLink = Awaited<ReturnType<typeof listRoomsWith>>[number]

export async function readProductLinks(db: Db, productId: number) {
  const [[kind], rooms, posts] = await Promise.all([
    db
      .select({ name: category.name })
      .from(product)
      .innerJoin(category, eq(category.id, product.categoryId))
      .where(eq(product.id, productId)),
    listRoomsWith(db, productId),
    listPostsWith(db, eq(product.id, productId)),
  ])
  return { kindName: kind?.name, rooms, posts }
}

async function readPrices(db: Db, kind: string, now: Date) {
  const discount = discounts(db, now)
  const isSoldOut = sql`${variant.stock} = 'sold-out'`
  const offer = db
    .select({
      price: salePrice(variant.price, discount.percent).as("sale_price"),
      counts:
        sql<boolean>`not ${isSoldOut} or bool_and(${isSoldOut}) over (partition by ${variant.productId})`.as(
          "counts"
        ),
    })
    .from(variant)
    .innerJoin(product, eq(product.id, variant.productId))
    .innerJoin(category, eq(category.id, product.categoryId))
    .leftJoin(discount, eq(discount.productId, variant.productId))
    .where(and(isShown, eq(category.slug, kind)))
    .as("offer")
  const [row] = await db
    .select({
      lowest: sql<number | null>`min(${offer.price})`,
      highest: sql<number | null>`max(${offer.price})`,
    })
    .from(offer)
    .where(eq(offer.counts, true))
  return row?.lowest && row.highest
    ? { lowest: row.lowest, highest: row.highest }
    : undefined
}

export async function readKindLinks(db: Db, kind: string, now: Date) {
  const [prices, posts] = await Promise.all([
    readPrices(db, kind, now),
    listPostsWith(db, eq(category.slug, kind)),
  ])
  return { prices, posts }
}
