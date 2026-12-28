import { z } from "zod/mini"

export const roles = ["owner", "staff"] as const
export type Role = (typeof roles)[number]

export const emailSchema = z
  .string()
  .check(z.trim(), z.toLowerCase(), z.email(), z.maxLength(254))
export const newPasswordSchema = z
  .string()
  .check(z.minLength(12), z.maxLength(128))

export const accountSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(200)),
  role: z.enum(roles),
})
export const newAccountSchema = z.extend(accountSchema, {
  email: emailSchema,
  password: newPasswordSchema,
})

export type User = { id: number; name: string; email: string; role: Role }
