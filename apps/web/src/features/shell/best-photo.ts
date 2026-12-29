import type { ShopCard } from "@workspace/db/shop"

type BestSeller = {
  category: Pick<ShopCard["category"], "slug">
  photo: Pick<
    NonNullable<ShopCard["photo"]>,
    "id" | "width" | "height" | "box"
  > | null
}

export function pickBestPhoto(best: BestSeller[], firstKind?: string) {
  const cutOut = best.filter(({ photo }) => photo?.box)
  const other = cutOut.find(({ category }) => category.slug !== firstKind)
  return (other ?? cutOut[0])?.photo
}
