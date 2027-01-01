import type { ShownPost } from "@workspace/db/post"

import { env } from "@/env"
import { sharedPhoto } from "@/lib/photo"
import { publicPage, siteUrl } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const articlesHead = (page: number) =>
  publicPage({
    path: page > 1 ? `/bai-viet?trang=${page}` : "/bai-viet",
    title:
      page > 1
        ? m.products_page({ title: m.articles_title(), page })
        : m.articles_title(),
    description: m.articles_description(),
  })

export function describeArticle({
  slug,
  title,
  summary,
  cover,
  publishedAt,
  updatedAt,
}: ShownPost) {
  const image = sharedPhoto(cover)
  return {
    path: `/bai-viet/${slug}` as const,
    type: "article" as const,
    title,
    description: summary,
    image,
    facts: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description: summary,
      image: siteUrl(image.path),
      datePublished: publishedAt.toISOString(),
      dateModified: updatedAt.toISOString(),
      publisher: {
        "@type": "Organization",
        name: env.VITE_APP_TITLE,
        url: siteUrl("/"),
      },
    },
  }
}
