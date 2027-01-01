import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  ItemContent,
  ItemDescription,
  ItemLink,
  ItemLinks,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Page } from "@workspace/ui/components/page"
import type { ReactElement } from "react"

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
      <Card>
        <CardContent>
          <ItemLinks className="lg:grid lg:grid-cols-2">
            <Work
              link={<Link to="/stats" />}
              title={m.stats_title()}
              text={m.home_stats()}
            />
            <Work
              link={<Link to="/products" />}
              title={m.products_heading()}
              text={m.home_items()}
            />
            <Work
              link={<Link to="/promotions" />}
              title={m.promotions_title()}
              text={m.home_promotions()}
            />
            <Work
              link={<Link to="/rooms" />}
              title={m.rooms_heading()}
              text={m.home_spaces()}
            />
            <Work
              link={<Link to="/posts" />}
              title={m.posts_title()}
              text={m.home_posts()}
            />
            <Work
              link={<Link to="/faqs" />}
              title={m.faqs_title()}
              text={m.home_faqs()}
            />
            <Work
              link={<Link to="/showrooms" />}
              title={m.showrooms_title()}
              text={m.home_stores()}
            />
            {user.role === "owner" && (
              <>
                <Work
                  link={<Link to="/settings" />}
                  title={m.settings_title()}
                  text={m.home_settings()}
                />
                <Work
                  link={<Link to="/accounts" />}
                  title={m.accounts_title()}
                  text={m.home_accounts()}
                />
              </>
            )}
            <Work
              link={<Link to="/password" />}
              title={m.password_title()}
              text={m.home_password()}
            />
          </ItemLinks>
        </CardContent>
      </Card>
    </Page>
  )
}

function Work({
  link,
  title,
  text,
}: {
  link: ReactElement
  title: string
  text: string
}) {
  return (
    <ItemLink render={link}>
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription>{text}</ItemDescription>
      </ItemContent>
    </ItemLink>
  )
}
