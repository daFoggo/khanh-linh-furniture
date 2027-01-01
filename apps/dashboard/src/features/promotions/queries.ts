import { mutationOptions, queryOptions } from "@tanstack/react-query"
import type { Promotion } from "@workspace/db/content"

import { readAgain } from "@/lib/read-again"
import {
  createPromotion,
  getOldPromotion,
  getPromotionHistory,
  getPromotionProducts,
  getPromotions,
  restorePromotion,
  setPromotionHidden,
  updatePromotion,
} from "./functions"
import type {
  PromotionChange,
  PromotionHidden,
  PromotionRestore,
  PromotionVersion,
} from "./schemas"

export const promotionsQuery = queryOptions({
  queryKey: ["promotions"],
  queryFn: () => getPromotions(),
})

export const promotionProductsQuery = queryOptions({
  queryKey: ["promotions", "products"],
  queryFn: () => getPromotionProducts(),
})

export const promotionHistoryQuery = (id: number) =>
  queryOptions({
    queryKey: ["promotions", id, "history"],
    queryFn: () => getPromotionHistory({ data: { id } }),
    staleTime: 0,
  })

export const oldPromotionQuery = ({ id, version }: PromotionVersion) =>
  queryOptions({
    queryKey: ["promotions", id, "history", version],
    queryFn: () => getOldPromotion({ data: { id, version } }),
  })

export const createPromotionMutation = mutationOptions({
  mutationFn: (data: Promotion) => createPromotion({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const updatePromotionMutation = mutationOptions({
  mutationFn: (data: PromotionChange) => updatePromotion({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const hidePromotionMutation = mutationOptions({
  mutationFn: (data: PromotionHidden) => setPromotionHidden({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})

export const restorePromotionMutation = mutationOptions({
  mutationFn: (data: PromotionRestore) => restorePromotion({ data }),
  onSettled: (_data, error, _input, _result, { client }) =>
    readAgain(client, error),
})
