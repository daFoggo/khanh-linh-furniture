import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, isNotFound, redirect } from "@tanstack/react-router"
import type { SearchSchemaInput } from "@tanstack/react-router"

import { HomePage } from "@/features/home/components/home-page"
import { renderQuickView } from "@/features/product/components/quick-view"
import { homeQuery } from "@/features/home/queries"
import { roomQuery } from "@/features/rooms/queries"
import { Kinds } from "@/features/shell/components/kinds"
import { shellQuery } from "@/features/shell/queries"
import { publicPage } from "@/lib/seo"
import { shopFacts } from "@/lib/shop-facts"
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
    const [{ seller }] = await Promise.all([
      queryClient.query(shellQuery),
      queryClient.query(homeQuery),
      room,
    ])
    return shopFacts(seller.phone)
  },
  head: ({ loaderData }) =>
    publicPage({
      path: "/",
      title: m.seo_home_title(),
      description: m.seo_home_description(),
      facts: loaderData,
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
