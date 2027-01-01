import { createFileRoute } from "@tanstack/react-router"

import { RoomsPage } from "@/features/rooms/components/rooms-page"
import { roomProductsQuery, roomsQuery } from "@/features/rooms/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/rooms")({
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.query(roomsQuery),
      context.queryClient.query(roomProductsQuery),
    ])
  },
  head: () => ({ meta: [{ title: m.rooms_heading() }] }),
  component: RoomsPage,
})
