import { accountSchema, newPasswordSchema } from "@workspace/db/user"
import type { newAccountSchema, User } from "@workspace/db/user"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const accountChangeSchema = z.extend(accountSchema, { id })
export const accountLockSchema = z.object({ id, isLocked: z.boolean() })
export const passwordResetSchema = z.object({ id, password: newPasswordSchema })

export type Account = User & { isLocked: boolean }
export type NewAccount = z.input<typeof newAccountSchema>
export type AccountChange = z.input<typeof accountChangeSchema>
export type AccountLock = z.input<typeof accountLockSchema>
export type PasswordReset = z.input<typeof passwordResetSchema>
