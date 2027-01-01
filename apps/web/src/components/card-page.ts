import type { ShopCard } from "@workspace/db/shop"

import { product } from "@/lib/addresses"

export function cardPage({
  slug,
  photo,
  openingColourId,
}: Pick<ShopCard, "slug" | "photo" | "openingColourId">) {
  const shown = photo?.colourId
  return product(slug, shown === openingColourId ? null : shown)
}
