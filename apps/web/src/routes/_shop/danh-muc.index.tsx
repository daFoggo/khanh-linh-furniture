import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Page } from "@workspace/ui/components/page"

import { Kinds } from "@/features/shell/components/kinds"
import { shellQuery } from "@/features/shell/queries"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/danh-muc/")({
  head: () =>
    publicPage({
      path: "/danh-muc",
      title: m.products_title(),
      description: m.products_description(),
    }),
  component: Products,
})

function Products() {
  const { data: shell } = useSuspenseQuery(shellQuery)
  return (
    <Page size="full">
      <PageHeading title={m.products_title()} lead={m.products_description()} />
      <Kinds shell={shell} />
    </Page>
  )
}
