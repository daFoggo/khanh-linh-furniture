import { hues } from "@workspace/db/shop"
import { z } from "zod/mini"

import { orders } from "./address"
import { parsePrice } from "./price"

export const productsInputSchema = z.object({
  loai: z.optional(z.string()),
  q: z.optional(z.union([z.string(), z.number(), z.boolean()])),
  mau: z.optional(z.enum(hues)),
  gia: z.optional(
    z.string().check(z.refine((text) => parsePrice(text) !== undefined))
  ),
  xep: z.optional(z.enum(orders)),
  trang: z.int().check(z.positive()),
})
export type ProductsInput = z.infer<typeof productsInputSchema>
