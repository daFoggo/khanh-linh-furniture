import type { ShopCard } from "@workspace/db/shop"

type BestSeller = {
  category: Pick<ShopCard["category"], "slug">
  photo: Pick<
    NonNullable<ShopCard["photo"]>,
    "id" | "width" | "height" | "box"
  > | null
}

type ShownKind = { slug: string; photo: { id: string } | null }

export function pickBestPhoto(best: BestSeller[], kinds: ShownKind[]) {
  const cutOut = best.filter(({ photo }) => photo?.box)
  const others = cutOut.filter(
    ({ category }) => category.slug !== kinds[0]?.slug
  )
  const isUnseen = (item: BestSeller) =>
    !kinds.some(({ photo }) => photo?.id === item.photo?.id)
  return (
    others.find(isUnseen) ??
    cutOut.find(isUnseen) ??
    others[0] ??
    cutOut[0]
  )?.photo
}
