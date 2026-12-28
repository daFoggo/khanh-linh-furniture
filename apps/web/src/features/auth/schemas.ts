import { safeReturnTo } from "@workspace/auth/return-to"
import { emailSchema } from "@workspace/db/user"
import { z } from "zod/mini"

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().check(z.minLength(1), z.maxLength(128)),
})

export const loginSearchSchema = z.object({
  redirect: z.optional(
    z.catch(z.pipe(z.string(), z.transform(safeReturnTo)), "/")
  ),
  error: z.catch(z.optional(z.literal("ended")), undefined),
})
