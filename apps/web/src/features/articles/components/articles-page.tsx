import { IconArticle } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import type { ShownPostSummary } from "@workspace/db/post"
import { ButtonLink } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/components/page"
import { Photo, PhotoFigure } from "@workspace/ui/components/photo"

import { Pages } from "@/components/pages"
import { article as articlePage, everything } from "@/lib/addresses"
import { photoSource } from "@/lib/photo"
import { m } from "@/paraglide/messages"
import { articlesQuery } from "../queries"
import { ArticleDate } from "./article-date"

const besideItsTitle = ""
const firstRow = 3

function Teaser({
  article: { slug, title, summary, publishedAt, cover },
  isFirstRow,
}: {
  article: ShownPostSummary
  isFirstRow: boolean
}) {
  return (
    <li className="group/teaser relative flex min-w-0 flex-col gap-4">
      <PhotoFigure className="aspect-3/2">
        <Photo
          {...photoSource(
            cover,
            "(min-width: 64rem) 32vw, (min-width: 40rem) 48vw, 100vw"
          )}
          alt={besideItsTitle}
          focusX={cover.focusX}
          focusY={cover.focusY}
          loading={isFirstRow ? "eager" : "lazy"}
        />
      </PhotoFigure>
      <div className="flex min-w-0 flex-col gap-1.5">
        <ArticleDate date={publishedAt} />
        <h2 className="text-xl leading-snug font-semibold text-balance wrap-anywhere">
          <Link
            {...articlePage(slug)}
            className="underline-offset-4 group-hover/teaser:underline after:absolute after:inset-0 after:rounded-tile"
          >
            {title}
          </Link>
        </h2>
        <p className="line-clamp-3 max-w-prose text-pretty wrap-anywhere text-muted-foreground">
          {summary}
        </p>
      </div>
    </li>
  )
}

function NoArticles() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <IconArticle aria-hidden="true" />
        </EmptyMedia>
        <PageHeading title={m.articles_none()} />
        <EmptyDescription>{m.articles_none_text()}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <ButtonLink variant="inverse" render={<Link {...everything} />}>
          {m.home_products()}
        </ButtonLink>
      </EmptyContent>
    </Empty>
  )
}

export function ArticlesPage({ page }: { page: number }) {
  const {
    data: { items, last },
  } = useSuspenseQuery(articlesQuery(page))
  return (
    <Page size="full">
      {items.length > 0 ? (
        <>
          <PageHeading
            key={page}
            title={m.articles_title()}
            lead={m.articles_description()}
          />
          <ul
            // oxlint-disable-next-line jsx-a11y/no-redundant-roles -- Safari does not call a list without markers a list, https://bugs.webkit.org/show_bug.cgi?id=170179
            role="list"
            className="grid grid-cols-1 gap-x-gap gap-y-12 pb-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {items.map((article, place) => (
              <Teaser
                key={article.slug}
                article={article}
                isFirstRow={place < firstRow}
              />
            ))}
          </ul>
          <Pages page={page} last={last} />
        </>
      ) : (
        <NoArticles />
      )}
    </Page>
  )
}
