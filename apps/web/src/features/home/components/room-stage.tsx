import { IconArrowRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { money } from "@workspace/db/marks"
import type { ShopCard, ShopPhoto } from "@workspace/db/shop"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Feature,
  FeatureMedia,
  FeatureText,
} from "@workspace/ui/components/feature"
import { ItemLinks } from "@workspace/ui/components/item"
import { Photo } from "@workspace/ui/components/photo"
import { Price, PriceFrom, PriceNow } from "@workspace/ui/components/price"
import {
  Section,
  SectionChoice,
  SectionChoices,
  SectionTitle,
} from "@workspace/ui/components/section"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"

import { ProductRow } from "@/components/product-row"
import { room as roomPage } from "@/lib/addresses"
import { photoSource } from "@/lib/photo"
import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"

type Name = { slug: string; name: string }
export type StageRoom = Name & {
  photo: Pick<
    ShopPhoto,
    "id" | "width" | "height" | "alt" | "focusX" | "focusY"
  >
  products: ShopCard[]
  total: number | null
  isFrom: boolean
}

const id = "theo-phong"

function Total({ room: { products, total, isFrom } }: { room: StageRoom }) {
  if (total === null || products.length < 2) return null
  const left = products.filter(({ isSoldOut }) => !isSoldOut).length
  return (
    <div>
      <FeatureText>
        {left === products.length
          ? m.room_total({ count: left })
          : m.room_total_left({ count: left })}
      </FeatureText>
      <Price>
        {isFrom && <PriceFrom>{m.price_from()}</PriceFrom>}
        <PriceNow>{money(total)}</PriceNow>
      </Price>
    </div>
  )
}

export function RoomStage({ rooms, room }: { rooms: Name[]; room: StageRoom }) {
  const [prevSlug, setPrevSlug] = useState(room.slug)
  const [hasSwitched, setHasSwitched] = useState(false)
  if (prevSlug !== room.slug) {
    setPrevSlug(room.slug)
    if (!hasSwitched) setHasSwitched(true)
  }
  const swapClass = hasSwitched
    ? "motion-safe:animate-[room-swap_250ms_var(--ease-expressive)]"
    : undefined

  return (
    <Section id={id}>
      <SectionTitle>{m.home_rooms()}</SectionTitle>
      <div className="grid grid-cols-1 gap-y-5 md:grid-cols-2 md:grid-rows-[auto_1fr] md:gap-x-8 lg:grid-cols-[3fr_2fr] lg:gap-x-14">
        <SectionChoices
          aria-label={m.rooms_choose()}
          className="md:col-start-2"
        >
          {rooms.map(({ slug, name }) => (
            <SectionChoice
              key={slug}
              render={
                <Link
                  to="/"
                  search={{ phong: slug }}
                  hash={id}
                  hashScrollIntoView={false}
                  resetScroll={false}
                  replace
                />
              }
              aria-current={slug === room.slug ? "true" : undefined}
            >
              {name}
            </SectionChoice>
          ))}
        </SectionChoices>
        <Feature
          key={room.slug}
          className={cn(
            "aspect-square md:col-start-1 md:row-span-2 md:row-start-1 md:aspect-auto md:min-h-144",
            swapClass
          )}
        >
          <FeatureMedia>
            <Photo
              {...photoSource(room.photo, "(min-width: 64rem) 58vw, 100vw")}
              focusX={room.photo.focusX}
              focusY={room.photo.focusY}
            />
          </FeatureMedia>
        </Feature>
        <div
          key={`list-${room.slug}`}
          className={cn(
            "flex min-w-0 flex-col gap-5 md:col-start-2",
            swapClass
          )}
        >
          {room.products.length > 0 && (
            <ItemLinks>
              {room.products.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </ItemLinks>
          )}
          <div className="mt-auto flex flex-wrap items-center justify-between gap-4">
            <Total room={room} />
            <ButtonLink
              variant="inverse"
              render={<Link {...roomPage(room.slug)} />}
            >
              {m.home_room({ name: insideSentence(room.name) })}
              <IconArrowRight data-icon="inline-end" aria-hidden="true" />
            </ButtonLink>
          </div>
        </div>
      </div>
    </Section>
  )
}
