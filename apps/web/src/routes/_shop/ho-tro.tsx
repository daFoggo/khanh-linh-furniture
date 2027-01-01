import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { HelpPage } from "@/features/help/components/help-page"
import { storeFacts } from "@/features/help/facts"
import { helpQuery } from "@/features/help/queries"
import { publicPage, titled } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/ho-tro")({
  loader: async ({ context }) => {
    const help = await context.queryClient.query(helpQuery)
    return storeFacts(help)
  },
  head: ({ loaderData }) =>
    publicPage({
      path: "/ho-tro",
      title: titled(m.seo_help_title()),
      description: m.seo_help_description(),
      facts: loaderData,
    }),
  component: Help,
})

function Help() {
  const { data: help } = useSuspenseQuery(helpQuery)
  return <HelpPage help={help} />
}
