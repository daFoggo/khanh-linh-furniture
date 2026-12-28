import { newPasswordSchema } from "@workspace/db/user"
import { z } from "zod/mini"

export const passwordChangeSchema = z.object({
  current: z.string().check(z.minLength(1), z.maxLength(128)),
  next: newPasswordSchema,
})
export type PasswordChange = z.output<typeof passwordChangeSchema>
