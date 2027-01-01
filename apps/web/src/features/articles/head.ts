import type { ShownPost } from "@workspace/db/post"

import { env } from "@/env"
import { shareImage } from "@/lib/photo"
import { publicPage, siteUrl } from "@/lib/seo"
import { m } from "@/paraglide/messages"

const withShop = (title: string) =>
  m.seo_title({ title, shop: env.VITE_APP_TITLE })

export function articlesHead(page: number) {
  const title = m.seo_articles_title()
  const description = m.seo_articles_description()
  return page > 1
    ? publicPage({
        path: `/bai-viet?trang=${page}`,
        title: withShop(m.products_page({ title, page })),
        description: m.seo_page_description({ description, page }),
      })
    : publicPage({ path: "/bai-viet", title: withShop(title), description })
}

export function describeArticle({
  slug,
  title,
  summary,
  cover,
  sharePath,
  publishedAt,
  updatedAt,
  authorName,
  authorNote,
}: ShownPost) {
  const shop = {
    "@type": "Organization",
    name: env.VITE_APP_TITLE,
    url: siteUrl("/"),
  }
  return {
    path: `/bai-viet/${slug}` as const,
    type: "article" as const,
    title: withShop(title),
    description: summary,
    image: shareImage(sharePath, cover.alt),
    facts: [
      {
        "@type": "Article",
        headline: title,
        description: summary,
        image: siteUrl(sharePath),
        datePublished: publishedAt.toISOString(),
        dateModified: (updatedAt ?? publishedAt).toISOString(),
        author: authorName
          ? {
              "@type": "Person",
              name: authorName,
              ...(authorNote && { description: authorNote }),
            }
          : shop,
        publisher: shop,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: m.articles_title(),
            item: siteUrl("/bai-viet"),
          },
          { "@type": "ListItem", position: 2, name: title },
        ],
      },
    ],
  }
}
