import type { ShopCard } from "@workspace/db/shop"

export function savedCard(
  product: ShopCard,
  colourId: number | null
): ShopCard {
  const colour = product.colours.find((one) => one.id === colourId)
  const fallback =
    product.photo &&
    (colour ? { ...product.photo, colourId: colour.id } : product.photo)
  return { ...product, photo: colour?.photo ?? fallback }
}
