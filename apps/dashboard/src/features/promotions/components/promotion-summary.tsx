import type { Promotion } from "@workspace/db/content"
import { PlainText } from "@workspace/ui/components/plain-text"

import { m } from "@/paraglide/messages"
import type { PromotionProductOption } from "../schemas"

export const formatDay = (iso: string) => {
  const [year, month, day] = iso.split("-")
  if (!year || !month || !day) return iso
  return `${day}/${month}/${year}`
}

export function PromotionSummary({
  promotion,
  products,
}: {
  promotion: Promotion
  products: PromotionProductOption[]
}) {
  const byId = new Map(products.map((item) => [item.id, item]))
  const labels = promotion.productIds.slice(0, 8).map((id) => {
    const found = byId.get(id)
    return found ? `${found.code} ${found.name}` : `#${id}`
  })
  const extra = promotion.productIds.length - labels.length
  const titleText = `${promotion.name} (-${promotion.percent}%)`
  const metaText = `${formatDay(promotion.startsOn)} – ${formatDay(promotion.endsOn)} · ${m.promotions_product_count({ count: promotion.productIds.length })}`

  return (
    <div className="flex flex-col gap-1">
      <PlainText weight="medium">{titleText}</PlainText>
      <PlainText>{metaText}</PlainText>
      {labels.length > 0 && (
        <PlainText>
          {extra > 0 ? `${labels.join(", ")} (+${extra})` : labels.join(", ")}
        </PlainText>
      )}
    </div>
  )
}
