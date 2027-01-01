import { expect, test, vi } from "vite-plus/test"

import { breadcrumbs, pageHead, publicPage } from "../seo"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const page = {
  path: "/san-pham/sofa-may",
  title: "Sofa Mây",
  description: "Sofa ba chỗ",
} as const

test("a page without a photo of its own shares the one of the shop", () => {
  const { meta } = publicPage(page)
  expect(meta).toEqual(
    expect.arrayContaining([
      { property: "og:image", content: "https://shop.test/chia-se-v1.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
    ])
  )
  expect(JSON.stringify(meta)).not.toContain("script:ld+json")
})

test("breadcrumbs start at the home page and count from one", () => {
  const steps = breadcrumbs({ name: "Sofa", path: "/danh-muc/sofa" })
  expect(steps.itemListElement).toEqual([
    {
      "@type": "ListItem",
      position: 1,
      name: "Trang chủ",
      item: "https://shop.test/",
    },
    {
      "@type": "ListItem",
      position: 2,
      name: "Sofa",
      item: "https://shop.test/danh-muc/sofa",
    },
  ])
})

test("the photo to share has a full address, its size and its words", () => {
  const { meta } = publicPage({
    ...page,
    image: { path: "/anh/a-800.webp", width: 800, height: 600, alt: "Sofa" },
  })
  expect(meta).toEqual(
    expect.arrayContaining([
      { property: "og:image", content: "https://shop.test/anh/a-800.webp" },
      { property: "og:image:width", content: "800" },
      { property: "og:image:height", content: "600" },
      { property: "og:image:alt", content: "Sofa" },
    ])
  )
})

test("each block of facts is a record of its own, in the words of schema.org", () => {
  const facts = [
    { "@type": "Product", name: "Sofa Mây" },
    { "@type": "BreadcrumbList" },
  ]
  const { meta } = publicPage({ ...page, facts })
  expect(meta.filter((tag) => "script:ld+json" in tag)).toEqual(
    facts.map((block) => ({
      "script:ld+json": { "@context": "https://schema.org", ...block },
    }))
  )
})

test("a page that only has a title stays out of search engines", () => {
  expect(pageHead({ title: "Sofa" })).toEqual({ meta: [{ title: "Sofa" }] })
  expect(pageHead(page)).toEqual(publicPage(page))
  expect(pageHead(undefined)).toEqual({})
})
