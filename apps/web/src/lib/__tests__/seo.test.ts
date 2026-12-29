import { expect, test, vi } from "vite-plus/test"

import { publicPage } from "../seo"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const page = {
  path: "/san-pham/sofa-may",
  title: "Sofa Mây",
  description: "Sofa ba chỗ",
} as const

test("a page without a photo names none", () => {
  const { meta } = publicPage(page)
  expect(JSON.stringify(meta)).not.toContain("og:image")
  expect(JSON.stringify(meta)).not.toContain("script:ld+json")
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

test("facts for a machine go along as they are", () => {
  const facts = { "@context": "https://schema.org", "@type": "Product" }
  expect(publicPage({ ...page, facts }).meta).toContainEqual({
    "script:ld+json": facts,
  })
})
