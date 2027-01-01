import { shareImage } from "@/lib/photo"
import { breadcrumbs, publicPage, titled } from "@/lib/seo"
import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"
import type { RoomPageData } from "./queries"

export function roomHead(page: RoomPageData | undefined) {
  if (!page?.room) return { meta: [{ title: m.rooms_title() }] }
  const { slug, name, photo, sharePath, products } = page.room
  const path = `/theo-phong/${slug}` as const
  return publicPage({
    path,
    title: titled(m.seo_room_title({ room: insideSentence(name) })),
    description:
      products.length > 0
        ? m.seo_room_description({ room: name, count: products.length })
        : m.seo_room_description_empty({ room: name }),
    image: shareImage(sharePath, photo.alt),
    facts: [breadcrumbs({ name, path })],
  })
}
