import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { HelpPage } from "@/features/help/components/help-page"
import { helpQuery } from "@/features/help/queries"
import { publicPage } from "@/lib/seo"

export const Route = createFileRoute("/_shop/ho-tro")({
  loader: async ({ context }) => {
    const { page } = await context.queryClient.query(helpQuery)
    return page
  },
  head: ({ loaderData }) => (loaderData ? publicPage(loaderData) : {}),
  component: Help,
})

function Help() {
  const { data: help } = useSuspenseQuery(helpQuery)
  return <HelpPage help={help} />
}
