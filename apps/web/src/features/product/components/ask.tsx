import { zaloText } from "@workspace/db/shop"
import type { ShopProduct } from "@workspace/db/shop"
import type { ComponentProps } from "react"

import { AskOnZalo } from "@/components/ask-on-zalo"
import { siteUrl } from "@/lib/seo"
import { pageOf } from "../view"
import type { Picked } from "../view"

const addressOf = (
  { slug, colours, sizes }: ShopProduct,
  { colour, size }: Picked
) => {
  const chosen = new URLSearchParams({
    ...(colour && colours.length > 1 && { mau: String(colour.id) }),
    ...(sizes.length > 1 && { co: String(size.id) }),
  }).toString()
  return siteUrl(chosen ? `${pageOf(slug)}?${chosen}` : pageOf(slug))
}

export function AskAboutProduct({
  product,
  picked,
  ...props
}: Omit<ComponentProps<typeof AskOnZalo>, "text" | "code" | "products"> & {
  product: ShopProduct
  picked: Picked
}) {
  const { id, name, sizes, code } = product
  const text = zaloText(
    {
      id,
      name,
      price: picked.variant.price,
      colour: picked.colour?.name,
      size: sizes.length > 1 ? picked.size.name : undefined,
    },
    addressOf(product, picked)
  )
  return <AskOnZalo text={text} code={code} products={[id]} {...props} />
}
