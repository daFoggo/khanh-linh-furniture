import { z } from "zod/mini"

export const adminPageSize = 24
export const adminStatuses = ["all", "published", "draft", "hidden"] as const
export type AdminStatus = (typeof adminStatuses)[number]

export const adminFilterSchema = z.object({
  q: z._default(z.string().check(z.trim(), z.maxLength(200)), ""),
  status: z._default(z.enum(adminStatuses), "all"),
  page: z._default(z.int().check(z.positive(), z.maximum(100_000)), 1),
})
export type AdminFilter = z.infer<typeof adminFilterSchema>
