import type { ShopProduct } from "@workspace/db/shop"
import { Dock, DockTitle } from "@workspace/ui/components/dock"
import { Note } from "@workspace/ui/components/facts"
import type { ComponentProps } from "react"

import { ProductPrice } from "@/components/product-price"
import { m } from "@/paraglide/messages"
import { chosenNames } from "../view"
import type { Picked } from "../view"
import { AskAboutProduct } from "./ask"

export function QuickAsk({
  product,
  picked,
  zalo,
  after,
}: {
  product: ShopProduct
  picked: Picked
  zalo: string
  after: ComponentProps<typeof Dock>["after"]
}) {
  const names = chosenNames(product, picked)
  return (
    <Dock
      aria-label={m.product_quick_ask({ name: product.name })}
      after={after}
    >
      <div className="min-w-0 flex-1 basis-28 pl-2">
        <DockTitle>{product.name}</DockTitle>
        {names.length > 0 && <Note>{names.join(", ")}</Note>}
        <ProductPrice size="sm" of={{ price: picked.variant.price }} />
      </div>
      <AskAboutProduct
        className="max-xs:grow"
        zalo={zalo}
        product={product}
        picked={picked}
      />
    </Dock>
  )
}
