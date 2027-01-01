import { siteOrigin } from "@workspace/core/request/site-origin"
import { shareSize } from "@workspace/db/photo-sizes"

import { env } from "@/env"
import { m } from "@/paraglide/messages"

type Address = `/${string}`
type Fact = string | number | undefined | Fact[] | { [name: string]: Fact }
export type Facts = { "@type": string; [name: string]: Fact }

export const siteUrl = (path: Address) => siteOrigin() + path

export const titled = (title: string) =>
  m.seo_title({ title, shop: env.VITE_APP_TITLE })

const shopImage = { path: "/chia-se-v1.jpg", ...shareSize } as const

export const breadcrumbs = (
  ...steps: { name: string; path: Address }[]
): Facts => ({
  "@type": "BreadcrumbList",
  itemListElement: [{ name: m.home_link(), path: "/" as const }, ...steps].map(
    ({ name, path }, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: siteUrl(path),
    })
  ),
})

export type PublicPage = {
  path: Address
  title: string
  description: string
  image?: { path: Address; width: number; height: number; alt: string }
  facts?: Facts[]
  type?: "website" | "article"
}

export function publicPage({
  path,
  title,
  description,
  image = { ...shopImage, alt: m.seo_share_alt() },
  facts = [],
  type = "website",
}: PublicPage) {
  const url = siteUrl(path)
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:site_name", content: m.seo_site_name() },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:locale", content: "vi_VN" },
      { property: "og:type", content: type },
      { property: "og:image", content: siteUrl(image.path) },
      { property: "og:image:width", content: String(image.width) },
      { property: "og:image:height", content: String(image.height) },
      { property: "og:image:alt", content: image.alt },
      ...facts.map((block): { title?: undefined; "script:ld+json": Facts } => ({
        "script:ld+json": { "@context": "https://schema.org", ...block },
      })),
    ],
    links: [{ rel: "canonical", href: url }],
  }
}

export function pageHead(page: PublicPage | { title: string } | undefined) {
  if (!page) return {}
  return "path" in page ? publicPage(page) : { meta: [{ title: page.title }] }
}
