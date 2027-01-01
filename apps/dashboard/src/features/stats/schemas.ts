import { visitRanges } from "@workspace/db/visit"
import { z } from "zod/mini"

const firstRange = "week"

export const statsSearchSchema = z.object({
  range: z._default(z.catch(z.enum(visitRanges), firstRange), firstRange),
})
