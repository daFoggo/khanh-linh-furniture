import { faqSchema } from "@workspace/db/content"
import type { Faq } from "@workspace/db/content"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const faqIdSchema = z.object({ id })
export const faqVersionSchema = z.object({ id, version: id })
export const faqChangeSchema = z.extend(faqSchema, faqVersionSchema.shape)
export const faqHiddenSchema = z.extend(faqVersionSchema, {
  isHidden: z.boolean(),
})
export const faqRestoreSchema = z.extend(faqVersionSchema, { from: id })
export const faqMoveSchema = z.object({ id, direction: z.enum(["up", "down"]) })

export type FaqVersion = z.infer<typeof faqVersionSchema>
export type SavedFaq = Faq & FaqVersion & { isHidden: boolean }
export type FaqChange = z.input<typeof faqChangeSchema>
export type FaqHidden = z.input<typeof faqHiddenSchema>
export type FaqRestore = z.input<typeof faqRestoreSchema>
export type FaqMove = z.input<typeof faqMoveSchema>
