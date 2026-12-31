import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, isNotFound, redirect } from "@tanstack/react-router"
import type { SearchSchemaInput } from "@tanstack/react-router"

import { env } from "@/env"
import { HomePage } from "@/features/home/components/home-page"
import { renderQuickView } from "@/features/product/components/quick-view"
import { homeQuery } from "@/features/home/queries"
import { roomQuery } from "@/features/rooms/queries"
import { Kinds } from "@/features/shell/components/kinds"
import { shellQuery } from "@/features/shell/queries"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/")({
  validateSearch: ({
    phong,
  }: { phong?: unknown } & SearchSchemaInput): { phong?: string } =>
    typeof phong === "string" ? { phong } : {},
  loaderDeps: ({ search: { phong } }) => ({ phong }),
  loader: async ({ context: { queryClient }, deps: { phong } }) => {
    const room = queryClient.query(roomQuery(phong)).catch((error: unknown) => {
      if (phong !== undefined && isNotFound(error))
        throw redirect({ to: "/", replace: true })
      throw error
    })
    await Promise.all([queryClient.query(homeQuery), room])
  },
  head: () =>
    publicPage({
      path: "/",
      title: env.VITE_APP_TITLE,
      description: m.home_description(),
    }),
  component: Home,
})

function Home() {
  const { data: home } = useSuspenseQuery(homeQuery)
  const { data: rooms } = useSuspenseQuery(
    roomQuery(Route.useLoaderDeps().phong)
  )
  const { data: shell } = useSuspenseQuery(shellQuery)
  return (
    <HomePage
      home={home}
      rooms={rooms}
      policy={shell.policy}
      zalo={shell.seller.zalo}
      productCount={shell.productCount}
      kinds={shell.productCount > 0 && <Kinds shell={shell} size="xl" />}
      quickView={renderQuickView}
    />
  )
}
