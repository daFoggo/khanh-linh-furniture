import type { ComponentProps } from "react"

import { ShopPromises } from "@/components/shop-promises"
import { Related } from "./related"
import { SeenIn } from "./seen-in"

export function Below({
  product,
  kind,
  ...shop
}: ComponentProps<typeof Related> &
  ComponentProps<typeof SeenIn> &
  ComponentProps<typeof ShopPromises>) {
  return (
    <>
      <Related product={product} kind={kind} />
      <SeenIn product={product} />
      <ShopPromises {...shop} />
    </>
  )
}
