import { money } from "@workspace/db/marks"
import type { ShopCard } from "@workspace/db/shop"
import {
  Price,
  PriceFrom,
  PriceNow,
  PriceWas,
} from "@workspace/ui/components/price"

import { m } from "@/paraglide/messages"

export function ProductPrice({
  of: { price, oldPrice, isFrom, isSoldOut },
  size,
}: {
  of: Pick<ShopCard, "price" | "oldPrice"> &
    Partial<Pick<ShopCard, "isFrom" | "isSoldOut">>
  size?: "sm" | "lg"
}) {
  const tone = isSoldOut ? "muted" : oldPrice === undefined ? "default" : "sale"
  return (
    <Price size={size}>
      {isFrom && <PriceFrom>{m.price_from()}</PriceFrom>}
      <PriceNow tone={tone}>{money(price)}</PriceNow>
      {oldPrice !== undefined && !isSoldOut && (
        <PriceWas label={m.price_was()}>{money(oldPrice)}</PriceWas>
      )}
    </Price>
  )
}
