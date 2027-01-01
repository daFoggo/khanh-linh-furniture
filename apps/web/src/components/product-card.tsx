import { Link } from "@tanstack/react-router"
import type { ShopCard } from "@workspace/db/shop"
import { Badge } from "@workspace/ui/components/badge"
import {
  ColourDots,
  ColourDotsMore,
} from "@workspace/ui/components/colour-dots"
import {
  ProductTile,
  ProductTileActions,
  ProductTileMedia,
  ProductTileMeta,
  ProductTileTitle,
} from "@workspace/ui/components/product-tile"
import { Swatch } from "@workspace/ui/components/swatch"
import type { ReactNode } from "react"

import { product as productPage } from "@/lib/addresses"
import { toneOf } from "@/lib/tone"
import { m } from "@/paraglide/messages"
import { AddToCartTileButton } from "./add-to-cart-tile-button"
import { ProductPhoto } from "./product-photo"
import { ProductPrice } from "./product-price"
import { SaveButton } from "./save-button"

const mostDots = 4

function Colours({ colours }: Pick<ShopCard, "colours">) {
  if (colours.length < 2) return null
  const more = colours.length - mostDots
  return (
    <ColourDots
      label={m.product_colours({
        count: colours.length,
        names: colours.map(({ name }) => name).join(", "),
      })}
    >
      {colours.slice(0, mostDots).map(({ id, hex }) => (
        <Swatch key={id} color={hex} />
      ))}
      {more > 0 && <ColourDotsMore>{m.product_more({ more })}</ColourDotsMore>}
    </ColourDots>
  )
}

function Mark({ percent, isSoldOut }: Pick<ShopCard, "percent" | "isSoldOut">) {
  if (isSoldOut) return <Badge variant="inverse">{m.product_sold_out()}</Badge>
  if (percent === undefined) return null
  return <Badge variant="sale">{m.product_percent({ percent })}</Badge>
}

export function ProductCard({
  product,
  span = "normal",
  loading,
  fetchPriority,
  quickView,
  note,
  onUnsave,
}: {
  product: ShopCard
  span?: "normal" | "wide"
  loading?: "lazy" | "eager"
  fetchPriority?: "high"
  quickView?: ReactNode
  note?: ReactNode
  onUnsave?: () => void
}) {
  const { photo } = product
  const shown = (span === "wide" && product.scene) || photo
  const colourId = photo?.colourId ?? null
  return (
    <ProductTile span={span} look={product.isSoldOut ? "faded" : "default"}>
      <ProductTileMedia
        tone={span === "wide" ? toneOf(product.category.tint) : undefined}
        align={product.hanging ? "top" : "bottom"}
      >
        <ProductPhoto
          photo={shown}
          tileScale={product.tileScale}
          loading={loading}
          fetchPriority={fetchPriority}
          sizes={
            span === "wide"
              ? "(min-width: 48rem) 50vw, 50vw"
              : "(min-width: 48rem) 25vw, 50vw"
          }
        />
        <Mark percent={product.percent} isSoldOut={product.isSoldOut} />
        <Colours colours={product.colours} />
        {quickView}
        {!product.isSoldOut && (
          <AddToCartTileButton
            className="absolute right-1 bottom-1 lg:right-3 lg:bottom-3"
            name={product.name}
            item={{ productId: product.id, colourId, sizeId: null }}
          />
        )}
      </ProductTileMedia>
      <ProductTileActions>
        <SaveButton
          id={product.id}
          name={product.name}
          colourId={colourId}
          onRemove={onUnsave}
        />
      </ProductTileActions>
      <ProductTileTitle
        render={<Link {...productPage(product.slug, colourId)} />}
      >
        {product.name}
      </ProductTileTitle>
      <ProductTileMeta>{product.material}</ProductTileMeta>
      {note}
      <ProductPrice of={product} />
    </ProductTile>
  )
}
