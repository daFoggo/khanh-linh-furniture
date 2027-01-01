import { eq, inArray, isNull, max } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import {
  photo,
  post,
  product,
  productPhoto,
  revision,
  room,
} from "./schema.server.ts"
import {
  hasSoldColour,
  isShown,
  isShownPost,
  listCategories,
} from "./shop.server.ts"

const readLastWrites = async (db: Db) => {
  const rows = await db
    .select({
      entity: revision.entity,
      id: revision.entityId,
      at: max(revision.createdAt),
    })
    .from(revision)
    .where(inArray(revision.entity, ["product", "room"]))
    .groupBy(revision.entity, revision.entityId)
  return (entity: "product" | "room", id: number) =>
    rows.find((row) => row.entity === entity && row.id === id)?.at ?? null
}

export async function listSitemap(db: Db) {
  const [categories, products, productPhotos, rooms, posts, lastWrite] =
    await Promise.all([
      listCategories(db),
      db
        .select({ id: product.id, slug: product.slug })
        .from(product)
        .where(isShown)
        .orderBy(product.id),
      db
        .select({
          productId: productPhoto.productId,
          id: photo.id,
          width: photo.width,
        })
        .from(productPhoto)
        .innerJoin(photo, eq(photo.id, productPhoto.photoId))
        .where(hasSoldColour)
        .orderBy(productPhoto.position, productPhoto.id),
      db
        .select({
          id: room.id,
          slug: room.slug,
          photo: { id: photo.id, width: photo.width },
        })
        .from(room)
        .innerJoin(photo, eq(photo.id, room.photoId))
        .where(isNull(room.hiddenAt))
        .orderBy(room.position, room.id),
      db
        .select({
          slug: post.slug,
          updatedAt: post.updatedAt,
          photo: { id: photo.id, width: photo.width },
        })
        .from(post)
        .innerJoin(photo, eq(photo.id, post.coverPhotoId))
        .where(isShownPost)
        .orderBy(post.id),
      readLastWrites(db),
    ])
  return {
    categories: categories.flatMap(({ slug, count }) =>
      count > 0 ? [slug] : []
    ),
    products: products.map(({ id, slug }) => ({
      slug,
      updatedAt: lastWrite("product", id),
      photos: productPhotos
        .filter(({ productId }) => productId === id)
        .map((row) => ({ id: row.id, width: row.width })),
    })),
    rooms: rooms.map(({ id, slug, photo: shown }) => ({
      slug,
      updatedAt: lastWrite("room", id),
      photos: [shown],
    })),
    posts: posts.map(({ slug, updatedAt, photo: cover }) => ({
      slug,
      updatedAt,
      photos: [cover],
    })),
  }
}
