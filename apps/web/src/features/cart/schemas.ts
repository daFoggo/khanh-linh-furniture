import { maxCartItems } from "@workspace/db/shop"
import { z } from "zod/mini"

export const cartIdsSchema = z.object({
  ids: z.array(z.int().check(z.positive())).check(z.maxLength(maxCartItems)),
})
