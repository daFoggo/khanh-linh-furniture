import { Link } from "@tanstack/react-router"
import type { ShopCard } from "@workspace/db/shop"
import { Badge } from "@workspace/ui/components/badge"
import {
  ItemContent,
  ItemDescription,
  ItemLink,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"

import { m } from "@/paraglide/messages"
import { cardPage } from "./card-page"
import { ProductPhoto } from "./product-photo"
import { ProductPrice } from "./product-price"

const besideItsName = ""

export function ProductRow({ product }: { product: ShopCard }) {
  return (
    <ItemLink size="lg" render={<Link {...cardPage(product)} />}>
      <ItemMedia variant="photo">
        <ProductPhoto
          photo={product.photo && { ...product.photo, alt: besideItsName }}
          sizes="4rem"
        />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          {product.name}
          {product.isSoldOut && (
            <Badge variant="secondary">{m.product_sold_out()}</Badge>
          )}
        </ItemTitle>
        <ItemDescription>{product.material}</ItemDescription>
        <ProductPrice of={product} size="sm" />
      </ItemContent>
    </ItemLink>
  )
}
