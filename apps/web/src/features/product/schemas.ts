import { z } from "zod/mini"

export const productSlugSchema = z.string()

const MAX_INT32 = 2_147_483_647
const chosen = (value: unknown) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= -MAX_INT32 - 1 &&
  value <= MAX_INT32
    ? value
    : undefined

export const productSearch = (
  search: Record<string, unknown>
): { mau?: number; co?: number } => ({
  mau: chosen(search.mau),
  co: chosen(search.co),
})
