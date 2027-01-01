import { and, eq, gte, sql } from "drizzle-orm"

import type { Db } from "./client.server.ts"
import { post, product, revision, room } from "./schema.server.ts"

export type PublicKind = "product" | "post" | "room"

const folders = {
  product: "/san-pham",
  post: "/bai-viet",
  room: "/theo-phong",
} as const
const tables = { product, post, room }

export async function readPublicPaths(
  db: Db,
  kind: PublicKind,
  id: number,
  { isLeaving = false } = {}
) {
  const table = tables[kind]
  const [row] = await db
    .select({
      slug: table.slug,
      version: table.version,
      isHidden: sql<boolean>`${table.hiddenAt} is not null`,
      isPublished:
        "publishedAt" in table
          ? sql<boolean>`${table.publishedAt} is not null`
          : sql<boolean>`true`,
    })
    .from(table)
    .where(eq(table.id, id))
  if (!row?.isPublished || (row.isHidden && !isLeaving)) return []
  const slugs = new Set([row.slug])
  const canStillMove = kind === "room"
  if (canStillMove) {
    const saved = await db
      .select({ slug: sql<string>`${revision.data}->>'slug'` })
      .from(revision)
      .where(
        and(
          eq(revision.entity, kind),
          eq(revision.entityId, id),
          gte(revision.version, row.version - 1)
        )
      )
    for (const { slug } of saved) slugs.add(slug)
  }
  return [...slugs].map((slug) => `${folders[kind]}/${slug}` as const)
}
