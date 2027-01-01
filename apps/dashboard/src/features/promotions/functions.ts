import { createServerFn } from "@tanstack/react-start"
import { requireStaff } from "@workspace/auth/session"
import { promotionSchema } from "@workspace/db/content"

import {
  promotionChangeSchema,
  promotionHiddenSchema,
  promotionIdSchema,
  promotionRestoreSchema,
  promotionVersionSchema,
} from "./schemas"
import {
  addPromotion,
  bringPromotionBack,
  changePromotion,
  hidePromotion,
  readOldPromotion,
  readPromotionHistory,
  readPromotionProducts,
  readPromotions,
} from "./server"

export const getPromotions = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readPromotions())

export const getPromotionProducts = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .handler(() => readPromotionProducts())

export const getPromotionHistory = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(promotionIdSchema)
  .handler(({ data }) => readPromotionHistory(data.id))

export const getOldPromotion = createServerFn({ method: "GET" })
  .middleware([requireStaff])
  .validator(promotionVersionSchema)
  .handler(({ data }) => readOldPromotion(data))

export const createPromotion = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(promotionSchema)
  .handler(({ context, data }) => addPromotion(context.user, data))

export const updatePromotion = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(promotionChangeSchema)
  .handler(({ context, data }) => changePromotion(context.user, data))

export const setPromotionHidden = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(promotionHiddenSchema)
  .handler(({ context, data }) => hidePromotion(context.user, data))

export const restorePromotion = createServerFn({ method: "POST" })
  .middleware([requireStaff])
  .validator(promotionRestoreSchema)
  .handler(({ context, data }) => bringPromotionBack(context.user, data))
