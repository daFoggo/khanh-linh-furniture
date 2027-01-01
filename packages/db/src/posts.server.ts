import {
  and,
  desc,
  DrizzleQueryError,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm"
import { DatabaseError } from "pg"

import { containsText, hasStatus, lastPage } from "./admin-list.server.ts"
import { type AdminFilter, adminPageSize } from "./admin-list.ts"
import type { Db, Tx } from "./client.server.ts"
import {
  createWithHistory,
  readRevision,
  type Save,
  saveWithHistory,
} from "./history.server.ts"
import { type Post, postSchema, publishProblem } from "./post.ts"
import type { PhotoMeta } from "./product.ts"
import { photo, post, product } from "./schema.server.ts"

type Target = Pick<Save, "id" | "version">
type Options = { userId: number | null; publish: boolean }

const toPost = (row: typeof post.$inferSelect): Post => ({
  slug: row.slug,
  title: row.title,
  summary: row.summary,
  cover:
    row.coverPhotoId === null || row.coverAlt === null
      ? null
      : {
          photoId: row.coverPhotoId,
          alt: row.coverAlt,
          focusX: row.coverFocusX,
          focusY: row.coverFocusY,
        },
  content: row.content,
})

const columnsOf = ({ cover, ...columns }: Post) => ({
  ...columns,
  coverPhotoId: cover?.photoId ?? null,
  coverAlt: cover?.alt ?? null,
  coverFocusX: cover?.focusX ?? 50,
  coverFocusY: cover?.focusY ?? 50,
})

const photoIdsOf = ({ cover, content }: Post) => [
  ...new Set([
    ...(cover ? [cover.photoId] : []),
    ...content.content.flatMap((block) =>
      block.type === "photo" ? [block.attrs.photoId] : []
    ),
  ]),
]

const isSlugTaken = (error: unknown) =>
  error instanceof DrizzleQueryError &&
  error.cause instanceof DatabaseError &&
  error.cause.constraint === "post_slug_unique"

async function missingPart(tx: Tx, values: Post) {
  const photoIds = photoIdsOf(values)
  const photos = await tx.$count(photo, inArray(photo.id, photoIds))
  if (photos < photoIds.length) return "missing-photo" as const
  const productIds = [
    ...new Set(
      values.content.content.flatMap((block) =>
        block.type === "productCard" ? [block.attrs.productId] : []
      )
    ),
  ]
  const products = await tx.$count(product, inArray(product.id, productIds))
  if (products < productIds.length) return "missing-product" as const
  return undefined
}

export async function listPostsAdmin(db: Db, filter: AdminFilter) {
  const where = and(
    hasStatus(post, filter.status),
    filter.q.trim() ? containsText(post.title, filter.q) : undefined
  )
  const total = await db.$count(post, where)
  const page = Math.min(filter.page, lastPage(total))
  const items = await db
    .select({
      id: post.id,
      slug: post.slug,
      title: post.title,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      hiddenAt: post.hiddenAt,
      version: post.version,
      cover: {
        id: photo.id,
        width: photo.width,
        height: photo.height,
        transparent: photo.transparent,
      },
    })
    .from(post)
    .leftJoin(photo, eq(photo.id, post.coverPhotoId))
    .where(where)
    .orderBy(desc(post.id))
    .limit(adminPageSize)
    .offset((page - 1) * adminPageSize)
  return { total, page, pageSize: adminPageSize, items }
}

export async function readPostAdmin(db: Db, id: number) {
  const [row] = await db.select().from(post).where(eq(post.id, id))
  if (!row) return undefined
  const values = postSchema.parse(toPost(row))
  const photos = await db
    .select({
      id: photo.id,
      width: photo.width,
      height: photo.height,
      transparent: photo.transparent,
    })
    .from(photo)
    .where(inArray(photo.id, photoIdsOf(values)))
  const photoMeta: Record<string, PhotoMeta> = Object.fromEntries(
    photos.map(({ id: photoId, ...meta }) => [photoId, meta])
  )
  return {
    id,
    version: row.version,
    publishedAt: row.publishedAt,
    hiddenAt: row.hiddenAt,
    updatedAt: row.updatedAt,
    post: values,
    photoMeta,
  }
}

export async function createPost(
  db: Db,
  values: Post,
  { userId, publish }: Options
) {
  try {
    return await createWithHistory(db, "post", userId, async (tx) => {
      const refused =
        (publish ? publishProblem(values) : undefined) ??
        (await missingPart(tx, values))
      if (refused) return { refused }
      const [row] = await tx
        .insert(post)
        .values({
          ...columnsOf(values),
          publishedAt: publish ? sql`now()` : null,
        })
        .returning({ id: post.id })
      if (!row) throw new Error("the post was not added")
      return { id: row.id, data: values }
    })
  } catch (error) {
    if (isSlugTaken(error)) return "slug-taken" as const
    throw error
  }
}

async function write(db: Db, save: Save, values: Post, publish = false) {
  try {
    return await saveWithHistory(
      db,
      { entity: "post", ...save },
      async (tx) => {
        const [saved] = await tx
          .select({ slug: post.slug, publishedAt: post.publishedAt })
          .from(post)
          .where(eq(post.id, save.id))
        if (!saved) throw new Error(`post ${save.id} is missing in a save`)
        const keepsSlug = saved.publishedAt || save.action === "restored"
        const data = { ...values, slug: keepsSlug ? saved.slug : values.slug }
        const isPublishing = publish && !saved.publishedAt
        const refused =
          (publish || saved.publishedAt ? publishProblem(data) : undefined) ??
          (await missingPart(tx, data))
        if (refused) return { refused }
        await tx
          .update(post)
          .set({
            ...columnsOf(data),
            updatedAt: sql`now()`,
            ...(isPublishing && { publishedAt: sql`now()` }),
          })
          .where(eq(post.id, save.id))
        return { data, ...(isPublishing && { action: "published" as const }) }
      }
    )
  } catch (error) {
    if (isSlugTaken(error)) return "slug-taken" as const
    throw error
  }
}

export const savePost = (
  db: Db,
  target: Target,
  values: Post,
  { userId, publish }: Options
) => write(db, { ...target, userId, action: "saved" }, values, publish)

export const publishPost = (
  db: Db,
  { id, version }: Target,
  userId: number | null
) =>
  saveWithHistory<"unchanged" | NonNullable<ReturnType<typeof publishProblem>>>(
    db,
    { entity: "post", id, version, userId, action: "published" },
    async (tx) => {
      const [row] = await tx
        .update(post)
        .set({
          publishedAt: sql`case when ${post.coverPhotoId} is not null then now() end`,
          updatedAt: sql`now()`,
        })
        .where(and(eq(post.id, id), isNull(post.publishedAt)))
        .returning()
      if (!row) return { refused: "unchanged" }
      const data = toPost(row)
      const refused = publishProblem(data)
      return refused ? { refused } : { data }
    }
  )

export const setPostHidden = (
  db: Db,
  { id, version, isHidden }: Target & { isHidden: boolean },
  userId: number | null
) =>
  saveWithHistory<"unchanged">(
    db,
    {
      entity: "post",
      id,
      version,
      userId,
      action: isHidden ? "hidden" : "shown",
    },
    async (tx) => {
      const [row] = await tx
        .update(post)
        .set({ hiddenAt: isHidden ? sql`now()` : null })
        .where(
          and(
            eq(post.id, id),
            isHidden ? isNull(post.hiddenAt) : isNotNull(post.hiddenAt)
          )
        )
        .returning()
      return row ? { data: toPost(row) } : { refused: "unchanged" }
    }
  )

export async function restorePost(
  db: Db,
  { id, version, from }: Target & { from: number },
  userId: number | null
) {
  const saved = postSchema.safeParse(await readRevision(db, "post", id, from))
  if (!saved.success) return "unreadable" as const
  return write(db, { id, version, userId, action: "restored" }, saved.data)
}
