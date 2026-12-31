import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { HelpPage } from "@/features/help/components/help-page"
import { helpQuery } from "@/features/help/queries"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/ho-tro")({
  loader: async ({ context }) => {
    await context.queryClient.query(helpQuery)
  },
  head: () =>
    publicPage({
      path: "/ho-tro",
      title: m.help_title(),
      description: m.help_description(),
    }),
  component: Help,
})

function Help() {
  const { data: help } = useSuspenseQuery(helpQuery)
  return <HelpPage help={help} />
}
