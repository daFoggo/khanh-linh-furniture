import type { ShopCard } from "@workspace/db/shop"

type Shown = Pick<ShopCard, "photo" | "isSoldOut" | "wide" | "hanging">

export function pickDelivered(cards: Shown[]) {
  const standing = cards.filter(
    ({ photo, isSoldOut, hanging }) => photo?.box && !isSoldOut && !hanging
  )
  return (standing.find(({ wide }) => wide) ?? standing[0])?.photo ?? null
}
