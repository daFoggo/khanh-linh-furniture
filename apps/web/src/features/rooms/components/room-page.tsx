import { IconArmchair } from "@tabler/icons-react"
import { Link, useHydrated } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { money } from "@workspace/db/marks"
import { productCode, zaloText } from "@workspace/db/shop"
import type { ShopCard } from "@workspace/db/shop"
import type { Settings } from "@workspace/db/settings"
import { Badge } from "@workspace/ui/components/badge"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { ListFoot } from "@workspace/ui/components/dock"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@workspace/ui/components/empty"
import { Note } from "@workspace/ui/components/facts"
import {
  Feature,
  FeatureMedia,
  FeatureText,
} from "@workspace/ui/components/feature"
import {
  ItemContent,
  ItemDescription,
  ItemLink,
  ItemLinks,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Page } from "@workspace/ui/components/page"
import { Photo } from "@workspace/ui/components/photo"
import { Price, PriceFrom, PriceNow } from "@workspace/ui/components/price"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import {
  ShapeNav,
  ShapeNavFigure,
  ShapeNavLabel,
  ShapeNavLink,
} from "@workspace/ui/components/shape-nav"

import { AskOnZalo } from "@/components/ask-on-zalo"
import { cardPage } from "@/components/card-page"
import { deliveryText } from "@/components/delivery-text"
import { ProductCard } from "@/components/product-card"
import { ProductPhoto } from "@/components/product-photo"
import { ProductPrice } from "@/components/product-price"
import { everything, room as roomPage } from "@/lib/addresses"
import { photoSource } from "@/lib/photo"
import { siteUrl } from "@/lib/seo"
import { insideSentence } from "@/lib/text"
import type { ReactNode } from "react"
import { m } from "@/paraglide/messages"
import type { Room, RoomPageData } from "../queries"

type Policy = Settings["policy"]

const shapes = [
  { shape: "cookie4", active: "flower" },
  { shape: "sunny", active: "cookie6" },
  { shape: "clover", active: "cookie4" },
  { shape: "gem", active: "clover" },
] as const

const besideItsName = ""

function Rooms({ rooms, room }: { rooms: RoomPageData["rooms"]; room: Room }) {
  return (
    <ShapeNav aria-label={m.rooms_choose()}>
      {rooms.map(({ slug, name, photo }, index) => (
        <ShapeNavLink
          key={slug}
          render={<Link {...roomPage(slug)} />}
          aria-current={slug === room.slug ? "page" : undefined}
        >
          <ShapeNavFigure
            variant="clip"
            {...(shapes[index % shapes.length] ?? shapes[0])}
          >
            <Photo
              {...photoSource(photo, "6rem")}
              alt={besideItsName}
              focusX={photo.focusX}
              focusY={photo.focusY}
              loading="eager"
              fetchPriority="low"
            />
          </ShapeNavFigure>
          <ShapeNavLabel>{name}</ShapeNavLabel>
        </ShapeNavLink>
      ))}
    </ShapeNav>
  )
}

function InPhoto({ product }: { product: ShopCard }) {
  return (
    <ItemLink size="lg" render={<Link {...cardPage(product)} />}>
      <ItemMedia variant="photo" className="size-16 md:size-18">
        <ProductPhoto
          photo={product.photo && { ...product.photo, alt: besideItsName }}
          sizes="4.5rem"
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

function Total({ room: { products, total, isFrom } }: { room: Room }) {
  if (total === null || products.length < 2) return null
  const left = products.filter(({ isSoldOut }) => !isSoldOut).length
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <FeatureText tone="default">
        {left === products.length
          ? m.room_total({ count: left })
          : m.room_total_left({ count: left })}
      </FeatureText>
      <Price size="lg">
        {isFrom && <PriceFrom>{m.price_from()}</PriceFrom>}
        <PriceNow>{money(total)}</PriceNow>
      </Price>
    </div>
  )
}

function Shown({
  room,
  zalo,
  policy,
}: {
  room: Room
  zalo: string
  policy: Policy
}) {
  const { photo, products, total } = room
  const hydrated = useHydrated()
  return (
    <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:min-h-[min(40rem,calc(100svh-var(--head)-2rem))] lg:grid-cols-[3fr_2fr]">
      <Feature className="aspect-4/3 lg:sticky lg:top-[calc(var(--head)+1rem)] lg:aspect-auto lg:h-full lg:max-h-[calc(100svh-var(--head)-2rem)] lg:min-h-[min(40rem,calc(100svh-var(--head)-2rem))]">
        <FeatureMedia>
          <Photo
            {...photoSource(photo, "(min-width: 64rem) 58vw, 100vw")}
            focusX={photo.focusX}
            focusY={photo.focusY}
            loading="eager"
            fetchPriority="high"
          />
        </FeatureMedia>
      </Feature>
      <div className="flex min-w-0 flex-col gap-4">
        <PageHeading
          key={room.slug}
          title={room.name}
          lead={
            products.length > 0
              ? m.room_opening({
                  room: room.name,
                  count: products.length,
                })
              : undefined
          }
        />
        {products.length > 0 && (
          <>
            <ItemLinks>
              {products.map((product) => (
                <InPhoto key={product.id} product={product} />
              ))}
            </ItemLinks>
            <ListFoot className="lg:mt-auto">
              <Total room={room} />
              <AskOnZalo
                size="lg"
                zalo={zalo}
                code={products.map(({ id }) => productCode(id)).join(", ")}
                products={products.map(({ id }) => id)}
                text={products
                  .map((item) =>
                    zaloText(item, siteUrl(`/san-pham/${item.slug}`))
                  )
                  .join("\n\n")}
              >
                {products.length === 1
                  ? m.room_ask_one()
                  : m.room_ask({ count: products.length })}
              </AskOnZalo>
            </ListFoot>
            {products.some(({ isSoldOut }) => !isSoldOut) && (
              <Button
                variant="secondary"
                size="lg"
                disabled={!hydrated}
                onClick={() => {
                  const available = products.filter(
                    ({ isSoldOut }) => !isSoldOut
                  )
                  void import("@/lib/cart-actions").then(({ addRoomToCart }) =>
                    addRoomToCart(
                      available.map((item) => ({
                        productId: item.id,
                        colourId: item.photo?.colourId ?? null,
                        sizeId: null,
                      }))
                    )
                  )
                }}
              >
                {products.filter(({ isSoldOut }) => !isSoldOut).length === 1
                  ? m.cart_room_add_one()
                  : m.cart_room_add({
                      count: products.filter(({ isSoldOut }) => !isSoldOut)
                        .length,
                    })}
              </Button>
            )}
            {total !== null && <Note>{deliveryText(total, policy)}</Note>}
          </>
        )}
      </div>
    </div>
  )
}

function NoRooms() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconArmchair aria-hidden="true" />
        </EmptyMedia>
        <PageHeading title={m.rooms_none()} />
        <EmptyDescription>{m.rooms_none_text()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink variant="inverse" render={<Link {...everything} />}>
          {m.home_products()}
        </ButtonLink>
      </EmptyContent>
    </Empty>
  )
}

export function RoomPage({
  page: { rooms, room },
  zalo,
  policy,
  quickView,
}: {
  page: RoomPageData
  zalo: string
  policy: Policy
  quickView?: (product: ShopCard) => ReactNode
}) {
  return (
    <Page size="full">
      {room ? (
        <div className="flex flex-col gap-sec">
          <div className="flex flex-col gap-8">
            {rooms.length > 1 && <Rooms rooms={rooms} room={room} />}
            <Shown room={room} zalo={zalo} policy={policy} />
          </div>
          {room.more.length > 0 && (
            <Section>
              <SectionTitle>
                {m.room_more({ name: insideSentence(room.name) })}
              </SectionTitle>
              <ProductGrid>
                {room.more.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    quickView={quickView?.(product)}
                  />
                ))}
              </ProductGrid>
            </Section>
          )}
        </div>
      ) : (
        <NoRooms />
      )}
    </Page>
  )
}
