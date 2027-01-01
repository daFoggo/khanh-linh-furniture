import { siteOrigin } from "@workspace/core/request/site-origin"

type Address = `/${string}`

export const siteUrl = (path: Address) => siteOrigin() + path

export function publicPage({
  path,
  title,
  description,
  image,
  facts,
  type = "website",
}: {
  path: Address
  title: string
  description: string
  image?: { path: Address; width: number; height: number; alt: string }
  facts?: Record<string, unknown>
  type?: "website" | "article"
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
      { property: "og:type", content: type },
      ...(image
        ? [
            { property: "og:image", content: siteUrl(image.path) },
            { property: "og:image:width", content: String(image.width) },
            { property: "og:image:height", content: String(image.height) },
            { property: "og:image:alt", content: image.alt },
          ]
        : []),
      ...(facts ? [{ "script:ld+json": facts }] : []),
    ],
    links: [{ rel: "canonical", href: url }],
  }
}
