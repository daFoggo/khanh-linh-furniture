import { setResponseHeader } from "@tanstack/react-start/server"
import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { promotionSchema } from "@workspace/db/content"
import type { Promotion } from "@workspace/db/content"
import { db } from "@workspace/db/instance"
import {
  createPromotion,
  listPromotionProducts,
  listPromotions,
  restorePromotion,
  savePromotion,
  setPromotionHidden,
} from "@workspace/db/promotions"
import { listRevisions, readRevision } from "@workspace/db/revisions"
import type { User } from "@workspace/db/user"
import type { z } from "zod/mini"

import type {
  promotionChangeSchema,
  promotionHiddenSchema,
  PromotionRestore,
  PromotionVersion,
} from "./schemas"

const unreadable = () => new ApiError(422, { code: "unreadable" })
const missingProduct = () =>
  new ApiError(422, { code: "missing-product", fields: ["productIds"] })

export function readPromotions() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listPromotions(db))
}

export function readPromotionProducts() {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listPromotionProducts(db))
}

export function readPromotionHistory(id: number) {
  setResponseHeader("Cache-Control", "private, no-store")
  return orUnavailable(() => listRevisions(db, "promotion", id))
}

export async function readOldPromotion({ id, version }: PromotionVersion) {
  setResponseHeader("Cache-Control", "private, no-store")
  const data = await orUnavailable(() =>
    readRevision(db, "promotion", id, version)
  )
  const old = promotionSchema.safeParse(data)
  if (!old.success) throw unreadable()
  return old.data
}

export async function addPromotion(user: User, values: Promotion) {
  const result = await orUnavailable(() => createPromotion(db, values, user.id))
  if (result === "missing-product") throw missingProduct()
}

async function save(
  run: () => Promise<
    number | "stale" | "unreadable" | "unchanged" | "missing-product"
  >
): Promise<void> {
  const result = await orUnavailable(run)
  if (result === "stale") throw new ApiError(409, { code: "stale" })
  if (result === "unreadable") throw unreadable()
  if (result === "missing-product") throw missingProduct()
}

export const changePromotion = (
  user: User,
  { id, version, ...values }: z.output<typeof promotionChangeSchema>
) => save(() => savePromotion(db, { id, version }, values, user.id))

export const hidePromotion = (
  user: User,
  change: z.output<typeof promotionHiddenSchema>
) => save(() => setPromotionHidden(db, change, user.id))

export const bringPromotionBack = (user: User, change: PromotionRestore) =>
  save(() => restorePromotion(db, change, user.id))
