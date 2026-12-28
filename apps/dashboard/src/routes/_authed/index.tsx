import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ButtonLink } from "@workspace/ui/components/button"
import { Page } from "@workspace/ui/components/page"

import { currentUserQuery } from "@/features/auth/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: m.home_title() }] }),
  component: Overview,
})

function Overview() {
  const { data: user } = useSuspenseQuery(currentUserQuery)

  return (
    <Page>
      <PageHeading title={m.home_hello({ name: user.name })} />
      <div className="flex flex-wrap gap-2">
        <ButtonLink variant="outline" render={<Link to="/faqs" />}>
          {m.faqs_title()}
        </ButtonLink>
        {user.role === "owner" && (
          <ButtonLink variant="outline" render={<Link to="/accounts" />}>
            {m.accounts_title()}
          </ButtonLink>
        )}
        <ButtonLink variant="outline" render={<Link to="/password" />}>
          {m.password_title()}
        </ButtonLink>
      </div>
    </Page>
  )
}
