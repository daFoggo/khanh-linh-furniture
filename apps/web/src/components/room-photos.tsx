import { Link } from "@tanstack/react-router"
import type { ShopPhoto } from "@workspace/db/shop"
import {
  Feature,
  FeatureCaption,
  FeatureLink,
  FeatureMedia,
  FeatureTitle,
} from "@workspace/ui/components/feature"
import { Photo } from "@workspace/ui/components/photo"
import { Section, SectionTitle } from "@workspace/ui/components/section"

import { room as roomPage } from "@/lib/addresses"
import { photoSource } from "@/lib/photo"
import { m } from "@/paraglide/messages"

type Room = {
  slug: string
  name: string
  photo: Pick<
    ShopPhoto,
    "id" | "width" | "height" | "alt" | "focusX" | "focusY"
  >
}

export function RoomPhotos({ rooms }: { rooms: Room[] }) {
  if (rooms.length === 0) return null
  return (
    <Section>
      <SectionTitle size="title">{m.home_rooms()}</SectionTitle>
      <div className="grid grid-cols-2 gap-gap lg:grid-cols-4">
        {rooms.map(({ slug, name, photo }) => (
          <Feature
            key={slug}
            className="aspect-4/5 only:col-span-full only:aspect-2/1 sm:aspect-square"
          >
            <FeatureMedia>
              <Photo
                {...photoSource(photo, "(min-width: 64rem) 24vw, 48vw")}
                focusX={photo.focusX}
                focusY={photo.focusY}
              />
            </FeatureMedia>
            <FeatureCaption>
              <FeatureTitle>
                <FeatureLink render={<Link {...roomPage(slug)} />}>
                  {name}
                </FeatureLink>
              </FeatureTitle>
            </FeatureCaption>
          </Feature>
        ))}
      </div>
    </Section>
  )
}
