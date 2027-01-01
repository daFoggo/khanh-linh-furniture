import { Link } from "@tanstack/react-router"
import type { Settings } from "@workspace/db/settings"
import { ButtonLink } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { FeatureText } from "@workspace/ui/components/feature"
import { Page } from "@workspace/ui/components/page"
import { ProductGrid } from "@workspace/ui/components/product-grid"
import { Section, SectionTitle } from "@workspace/ui/components/section"
import type { ComponentProps, ReactNode } from "react"

import type { ShopCard } from "@workspace/db/shop"
import { ProductCard } from "@/components/product-card"
import { ShopPromises } from "@/components/shop-promises"
import { everything, onSale } from "@/lib/addresses"
import { tileSpans } from "@/lib/tile-spans"
import { m } from "@/paraglide/messages"
import type { Home } from "../queries"
import { HomeTop } from "./home-top"
import { RoomStage } from "./room-stage"

function BestSellers({
  best,
  quickView,
}: Pick<Home, "best"> & { quickView?: (card: ShopCard) => ReactNode }) {
  if (best.length === 0) return null
  const spans = tileSpans(best)
  return (
    <Section>
      <SectionTitle>{m.home_best()}</SectionTitle>
      <ProductGrid>
        {best.map((card, index) => (
          <ProductCard
            key={card.id}
            product={card}
            span={spans[index]}
            quickView={quickView?.(card)}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}

function Sale({
  sale,
  quickView,
}: Pick<Home, "sale"> & { quickView?: (card: ShopCard) => ReactNode }) {
  const deepest = sale.items[0]?.percent
  if (deepest === undefined) return null
  return (
    <Section
      surface="tone"
      tone="butter"
      className="xl:grid xl:grid-cols-[1fr_2fr] xl:gap-gap"
    >
      <div className="flex flex-col items-start gap-6 md:max-xl:flex-row md:max-xl:items-center md:max-xl:gap-8 xl:justify-between">
        <Badge variant="burst" className="-mt-1 -ml-2" render={<div />}>
          <div>{m.home_sale_up_to()}</div>
          {m.product_percent({ percent: deepest })}
        </Badge>
        <div className="flex flex-col items-start gap-4">
          <SectionTitle>{m.home_sale({ count: sale.total })}</SectionTitle>
          <FeatureText tone="default">{m.home_sale_text()}</FeatureText>
          <ButtonLink variant="inverse" render={<Link {...onSale} />}>
            {m.home_sale_all()}
          </ButtonLink>
        </div>
      </div>
      <ProductGrid columns={3}>
        {sale.items.map((card) => (
          <ProductCard
            key={card.id}
            product={card}
            quickView={quickView?.(card)}
          />
        ))}
      </ProductGrid>
    </Section>
  )
}

export function HomePage({
  home,
  rooms,
  policy,
  zalo,
  productCount,
  kinds,
  quickView,
}: {
  home: Home
  rooms: Omit<ComponentProps<typeof RoomStage>, "room"> & {
    room: ComponentProps<typeof RoomStage>["room"] | null
  }
  policy: Settings["policy"]
  zalo: string
  productCount: number
  kinds?: ReactNode
  quickView?: (card: ShopCard) => ReactNode
}) {
  return (
    <Page size="full">
      <div className="flex flex-col gap-sec">
        <HomeTop home={home} />
        {kinds && (
          <Section>
            <div className="flex flex-col gap-2">
              <SectionTitle>{m.home_kinds()}</SectionTitle>
              <FeatureText>{m.home_opening()}</FeatureText>
            </div>
            {kinds}
          </Section>
        )}
        <div className="flex flex-col items-center gap-10">
          <div className="w-full">
            <BestSellers best={home.best} quickView={quickView} />
          </div>
          <ButtonLink
            variant="inverse"
            size="lg"
            render={<Link {...everything} />}
          >
            {productCount > 0
              ? m.home_products_count({ count: productCount })
              : m.home_products()}
          </ButtonLink>
        </div>
        <Sale sale={home.sale} quickView={quickView} />
        {rooms.room && <RoomStage rooms={rooms.rooms} room={rooms.room} />}
        <ShopPromises policy={policy} zalo={zalo} showrooms={home.showrooms} />
      </div>
    </Page>
  )
}
