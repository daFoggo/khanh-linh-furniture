import { createFileRoute } from "@tanstack/react-router"

import { ShowroomsPage } from "@/features/showrooms/components/showrooms-page"
import { showroomsQuery } from "@/features/showrooms/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/showrooms")({
  loader: async ({ context }) => {
    await context.queryClient.query(showroomsQuery)
  },
  head: () => ({ meta: [{ title: m.showrooms_title() }] }),
  component: ShowroomsPage,
})
