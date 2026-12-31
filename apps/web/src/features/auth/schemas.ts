import { emailSchema } from "@workspace/db/user"
import { z } from "zod/mini"

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().check(z.minLength(1), z.maxLength(128)),
})
