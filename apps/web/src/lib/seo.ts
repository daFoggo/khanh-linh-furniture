import { siteOrigin } from "@workspace/core/request/site-origin"

export const siteUrl = (path: `/${string}`) => siteOrigin() + path

export function publicPage({
  path,
  title,
  description,
}: {
  path: `/${string}`
  title: string
  description: string
}) {
  const url = siteUrl(path)
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:locale", content: "vi_VN" },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: url }],
  }
}
