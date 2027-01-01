import type { readRoom } from "@workspace/db/shop-reader"

import { shareImage } from "@/lib/photo"
import { breadcrumbs, titled } from "@/lib/seo"
import type { PublicPage } from "@/lib/seo"
import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"

export function describeRoom({
  slug,
  name,
  photo,
  sharePath,
  products,
}: NonNullable<Awaited<ReturnType<typeof readRoom>>>): PublicPage {
  const path = `/theo-phong/${slug}` as const
  return {
    path,
    title: titled(m.seo_room_title({ room: insideSentence(name) })),
    description:
      products.length > 0
        ? m.seo_room_description({ room: name, count: products.length })
        : m.seo_room_description_empty({ room: name }),
    image: shareImage(sharePath, photo.alt),
    facts: [breadcrumbs({ name, path })],
  }
}
