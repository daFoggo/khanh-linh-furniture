import { and, type Column, isNotNull, isNull, sql } from "drizzle-orm"

import { adminPageSize, type AdminStatus } from "./admin-list.ts"

const foldSearch = (text: string) =>
  text
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")

const escapeLike = (text: string) => text.replaceAll(/[\\%_]/g, "\\$&")

const isStorable = (text: string) => !text.includes("\0")

export function containsText(column: Column, q: string) {
  if (!isStorable(q)) return sql`false`
  const pattern = `%${escapeLike(foldSearch(q.trim()))}%`
  return sql`translate(lower(unaccent(${column})), 'đ', 'd') like ${pattern} escape '\\'`
}

export function hasStatus(
  { publishedAt, hiddenAt }: { publishedAt: Column; hiddenAt: Column },
  status: AdminStatus
) {
  if (status === "hidden") return isNotNull(hiddenAt)
  if (status === "published")
    return and(isNull(hiddenAt), isNotNull(publishedAt))
  if (status === "draft") return and(isNull(hiddenAt), isNull(publishedAt))
  return undefined
}

export const lastPage = (total: number) =>
  Math.max(1, Math.ceil(total / adminPageSize))
