import { IconChevronLeft } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import type { ShopCard } from "@workspace/db/shop"
import { ButtonLink } from "@workspace/ui/components/button"
import { Page } from "@workspace/ui/components/page"
import { Photo, PhotoFigure } from "@workspace/ui/components/photo"
import type { ReactNode } from "react"

import { articles } from "@/lib/addresses"
import { photoSource } from "@/lib/photo"
import { m } from "@/paraglide/messages"
import { groupProducts } from "../blocks"
import { articleQuery } from "../queries"
import { ArticleDate } from "./article-date"
import { ArticleText } from "./article-text"

export function ArticlePage({
  slug,
  quickView,
}: {
  slug: string
  quickView?: (product: ShopCard) => ReactNode
}) {
  const {
    data: { article },
  } = useSuspenseQuery(articleQuery(slug))
  const { title, summary, cover, publishedAt, content } = article
  return (
    <Page size="full">
      <article className="mx-auto flex w-full max-w-2xl min-w-0 flex-col gap-8 lg:max-w-4xl">
        <header className="flex min-w-0 flex-col items-start gap-4">
          <ButtonLink
            variant="ghost"
            size="sm"
            className="-ml-3"
            render={<Link {...articles} />}
          >
            <IconChevronLeft
              data-icon="inline-start"
              aria-hidden="true"
              className="transition-[translate] duration-200 ease-out motion-safe:group-hover/button:-translate-x-1"
            />
            {m.articles_title()}
          </ButtonLink>
          <ArticleDate date={publishedAt} />
          <PageHeading key={slug} title={title} />
          <p className="text-lg text-pretty wrap-anywhere text-muted-foreground">
            {summary}
          </p>
        </header>
        <PhotoFigure className="aspect-3/2 md:aspect-video lg:aspect-2/1">
          <Photo
            {...photoSource(
              cover,
              "(min-width: 64rem) 56rem, (min-width: 44rem) 42rem, 100vw"
            )}
            focusX={cover.focusX}
            focusY={cover.focusY}
            loading="eager"
            fetchPriority="high"
          />
        </PhotoFigure>
        <ArticleText parts={groupProducts(content)} quickView={quickView} />
      </article>
    </Page>
  )
}
