import { z } from "zod/mini"

export const suggestSchema = z.object({ q: z.string().check(z.maxLength(100)) })
