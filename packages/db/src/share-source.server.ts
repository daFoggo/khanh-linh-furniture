import { and, eq } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import type { SharePath } from "./photo-sizes.ts"
import type { Box } from "./product.ts"
import { category, photo, post } from "./schema.server.ts"
import {
  photoToShare,
  shareImagePath,
  type ShareKind,
} from "./share-image.server.ts"
import {
  findProductId,
  isShownPost,
  listCartProducts,
  listCategories,
  listRooms,
} from "./shop.server.ts"

type Drawn = {
  photo: { id: string; box?: Box | null; focusX?: number; focusY?: number }
  tint?: string | null
  shape?: string | null
  hanging?: boolean
}
export type ShareSource = Drawn & {
  path: SharePath
  size: { width: number; height: number; transparent: boolean }
}

const readers: Record<
  ShareKind,
  (db: Db, slug: string, now: Date) => Promise<Drawn | undefined>
> = {
  "san-pham": async (db, slug, now) => {
    const id = await findProductId(db, slug)
    const [item] = id === undefined ? [] : await listCartProducts(db, [id], now)
    const shared = item && photoToShare(item)
    if (!shared) return undefined
    const [kind] = await db
      .select({ shape: category.shape })
      .from(category)
      .where(eq(category.slug, item.category.slug))
    return {
      photo: shared,
      tint: item.category.tint,
      shape: kind?.shape,
      hanging: item.hanging,
    }
  },
  "danh-muc": async (db, slug) => {
    const kind = (await listCategories(db)).find((row) => row.slug === slug)
    return kind?.photo ? { ...kind, photo: kind.photo } : undefined
  },
  "theo-phong": async (db, slug) =>
    (await listRooms(db)).find((row) => row.slug === slug),
  "bai-viet": async (db, slug) => {
    const [row] = await db
      .select({
        id: photo.id,
        focusX: post.coverFocusX,
        focusY: post.coverFocusY,
      })
      .from(post)
      .innerJoin(photo, eq(photo.id, post.coverPhotoId))
      .where(and(isShownPost, eq(post.slug, slug)))
    return row && { photo: row }
  },
}

export async function readShareSource(
  db: Db,
  kind: ShareKind,
  slug: string,
  now: Date
): Promise<ShareSource | undefined> {
  const drawn = await readers[kind](db, slug, now)
  if (!drawn) return undefined
  const [size] = await db
    .select({
      width: photo.width,
      height: photo.height,
      transparent: photo.transparent,
    })
    .from(photo)
    .where(eq(photo.id, drawn.photo.id))
  if (!size) return undefined
  const { photo: shared, tint, shape, hanging } = drawn
  const source = { photo: shared, tint, shape, hanging }
  return { ...source, size, path: shareImagePath({ kind, slug, ...source }) }
}
