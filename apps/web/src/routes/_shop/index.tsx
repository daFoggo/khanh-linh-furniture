import { Link, createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ButtonLink } from "@workspace/ui/components/button"
import { Page } from "@workspace/ui/components/page"

import { env } from "@/env"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_shop/")({
  head: () =>
    publicPage({
      path: "/",
      title: env.VITE_APP_TITLE,
      description: m.home_description(),
    }),
  component: Home,
})

function Home() {
  return (
    <Page size="full">
      <PageHeading title={m.home_heading()} lead={m.home_description()} />
      <div className="flex">
        <ButtonLink render={<Link to="/danh-muc" />}>
          {m.home_products()}
        </ButtonLink>
      </div>
    </Page>
  )
}
