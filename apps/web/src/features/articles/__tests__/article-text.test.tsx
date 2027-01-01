import {
  RouterContextProvider,
  createMemoryHistory,
  createRootRoute,
  createRouter,
} from "@tanstack/react-router"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, test, vi } from "vite-plus/test"

import { ArticleText } from "../components/article-text"

vi.mock("@workspace/core/request/site-origin", () => ({
  siteOrigin: () => "https://shop.test",
}))

const router = createRouter({
  routeTree: createRootRoute(),
  history: createMemoryHistory(),
})

const linkTo = (href: string) =>
  renderToStaticMarkup(
    <RouterContextProvider router={router}>
      <ArticleText
        parts={[
          {
            type: "paragraph",
            content: [
              {
                type: "text",
                text: "<b>chữ</b>",
                marks: [{ type: "link", attrs: { href } }],
              },
            ],
          },
        ]}
      />
    </RouterContextProvider>
  )

test("an address that is not safe leaves its words, without a link", () => {
  for (const href of [
    "javascript:alert(1)",
    "data:text/html,x",
    "http://a.test",
    "//a.test",
    "/\\a.test",
    "/\ta.test",
  ]) {
    const html = linkTo(href)
    expect(html).toContain("&lt;b&gt;chữ&lt;/b&gt;")
    expect(html).not.toContain("<a")
  }
})

test("only a link to another site opens a tab of its own", () => {
  const outside = linkTo("https://a.test/x")
  for (const part of [
    'href="https://a.test/x"',
    'target="_blank"',
    'rel="noopener"',
  ]) {
    expect(outside).toContain(part)
  }
  for (const [href, written] of [
    ["/danh-muc?xep=gia-tang#a", "https://shop.test/danh-muc?xep=gia-tang#a"],
    ["https://shop.test/ho-tro", "https://shop.test/ho-tro"],
    ["tel:0900", "tel:0900"],
    ["mailto:a@b.test", "mailto:a@b.test"],
  ] as const) {
    expect(linkTo(href)).toContain(`href="${written}"`)
    expect(linkTo(href)).not.toContain("target")
  }
})
