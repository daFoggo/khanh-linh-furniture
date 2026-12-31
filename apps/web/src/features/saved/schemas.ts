import { maxCardIds } from "@workspace/db/shop"
import { z } from "zod/mini"

export const savedIdsSchema = z.object({
  ids: z.array(z.int()).check(z.maxLength(maxCardIds)),
})
