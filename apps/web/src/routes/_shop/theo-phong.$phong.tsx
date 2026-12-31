import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { renderQuickView } from "@/features/product/components/quick-view"
import { RoomPage } from "@/features/rooms/components/room-page"
import { roomHead } from "@/features/rooms/head"
import { roomQuery } from "@/features/rooms/queries"
import { shellQuery } from "@/features/shell/queries"

export const Route = createFileRoute("/_shop/theo-phong/$phong")({
  loader: ({ context, params }) =>
    context.queryClient.query(roomQuery(params.phong)),
  head: ({ loaderData }) => roomHead(loaderData),
  component: Room,
})

function Room() {
  const { phong } = Route.useParams()
  const { data: page } = useSuspenseQuery(roomQuery(phong))
  const { data: shell } = useSuspenseQuery(shellQuery)
  return (
    <RoomPage
      page={page}
      zalo={shell.seller.zalo}
      policy={shell.policy}
      quickView={renderQuickView}
    />
  )
}
