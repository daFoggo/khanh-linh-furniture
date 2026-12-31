import { sharedPhoto } from "@/lib/photo"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"
import type { RoomPageData } from "./queries"

export function roomHead(page: RoomPageData | undefined) {
  if (!page?.room) return { meta: [{ title: m.rooms_title() }] }
  const { slug, name, photo } = page.room
  return publicPage({
    path: `/theo-phong/${slug}`,
    title: m.room_title({ name }),
    description: m.room_description({ name }),
    image: sharedPhoto(photo),
  })
}
