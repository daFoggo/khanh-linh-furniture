import { createFileRoute } from "@tanstack/react-router"

import { PromotionsPage } from "@/features/promotions/components/promotions-page"
import {
  promotionProductsQuery,
  promotionsQuery,
} from "@/features/promotions/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/promotions")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.query(promotionsQuery),
      context.queryClient.query(promotionProductsQuery),
    ])
  },
  head: () => ({ meta: [{ title: m.promotions_title() }] }),
  component: PromotionsPage,
})
