import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { renderQuickView } from "@/features/product/components/quick-view"
import { RoomPage } from "@/features/rooms/components/room-page"
import { roomQuery } from "@/features/rooms/queries"
import { shellQuery } from "@/features/shell/queries"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/theo-phong/$phong")({
  loader: ({ context, params }) =>
    context.queryClient.query(roomQuery(params.phong)),
  head: ({ loaderData }) =>
    loaderData?.page
      ? publicPage(loaderData.page)
      : { meta: [{ title: m.rooms_title() }] },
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
