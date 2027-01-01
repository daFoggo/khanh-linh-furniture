import type { Db } from "./client.server.ts"
import { post, product } from "./schema.server.ts"
import {
  isShown,
  isShownPost,
  listCategories,
  listRooms,
} from "./shop.server.ts"

export async function listSitemap(db: Db) {
  const [categories, products, rooms, posts] = await Promise.all([
    listCategories(db),
    db
      .select({ slug: product.slug })
      .from(product)
      .where(isShown)
      .orderBy(product.id),
    listRooms(db),
    db
      .select({ slug: post.slug })
      .from(post)
      .where(isShownPost)
      .orderBy(post.id),
  ])
  return {
    categories: categories.flatMap(({ slug, count }) =>
      count > 0 ? [slug] : []
    ),
    products: products.map(({ slug }) => slug),
    rooms: rooms.map(({ slug }) => slug),
    posts: posts.map(({ slug }) => slug),
  }
}
