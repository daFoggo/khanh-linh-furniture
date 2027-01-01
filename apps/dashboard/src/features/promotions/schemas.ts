import { promotionSchema } from "@workspace/db/content"
import type { Promotion } from "@workspace/db/content"
import type { PromotionStatus } from "@workspace/db/promotions"
import { z } from "zod/mini"

const id = z.int32().check(z.positive())

export const promotionIdSchema = z.object({ id })
export const promotionVersionSchema = z.object({ id, version: id })
export const promotionChangeSchema = z.extend(
  promotionSchema,
  promotionVersionSchema.shape
)
export const promotionHiddenSchema = z.extend(promotionVersionSchema, {
  isHidden: z.boolean(),
})
export const promotionRestoreSchema = z.extend(promotionVersionSchema, {
  from: id,
})

export type PromotionVersion = z.infer<typeof promotionVersionSchema>
export type SavedPromotion = Promotion &
  PromotionVersion & { isHidden: boolean; status: PromotionStatus }
export type PromotionProductOption = {
  id: number
  code: string
  name: string
  categoryName: string
  isPublished: boolean
  isHidden: boolean
}
export type PromotionChange = z.input<typeof promotionChangeSchema>
export type PromotionHidden = z.input<typeof promotionHiddenSchema>
export type PromotionRestore = z.input<typeof promotionRestoreSchema>
