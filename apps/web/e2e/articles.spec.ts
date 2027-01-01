import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { findTooWide } from "../../../tooling/large-text"
import { openShop } from "./helpers/own-shop"
import type { OwnShop } from "./helpers/own-shop"
import { article, draftArticle, hiddenArticle } from "./helpers/shop"

test.describe.configure({ mode: "default" })

let shop: OwnShop
test.beforeAll(async () => {
  shop = await openShop("articlesShop")
})
test.afterAll(() => shop.close())

const main = (page: Page) => page.getByRole("main")
const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const cards = (page: Page) => main(page).locator("[data-slot=product-tile]")
const teasers = (page: Page) =>
  main(page).getByRole("heading", { level: 2 }).getByRole("link")
const at = (slug: string) => `${shop.origin}/bai-viet/${slug}`
const content = (page: Page, selector: string) =>
  page.locator(`head ${selector}`).getAttribute("content")

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("an article shows every kind of block, and the prices of today", async ({
    page,
  }) => {
    await page.goto(at(article))
    await expect(heading(page)).toHaveText("Chọn sofa cho phòng nhỏ")
    const text = main(page)
    await expect(text).toContainText("Tóm tắt: Chọn sofa cho phòng nhỏ")
    await expect(text.locator("strong")).toHaveText("Chữ đậm")
    await expect(text.locator("em")).toHaveText("chữ nghiêng")
    await expect(
      text.getByRole("heading", { level: 2, name: "Đo phòng" })
    ).toBeVisible()
    await expect(
      text.getByRole("heading", { level: 3, name: "Các bước" })
    ).toBeVisible()
    await expect(text.locator("article ul li").first()).toHaveText(
      "Lối đi 75 cm"
    )
    await expect(text.locator("ol")).toHaveAttribute("start", "3")
    await expect(text.locator("ol > li")).toHaveText([
      "Đo tường",
      "Trừ chỗ mở cửa",
    ])
    await expect(
      text.getByRole("img", { name: "Sofa sát tường" })
    ).toBeVisible()
    await expect(text.getByRole("img", { name: "Phòng khách xanh" })).toHaveCSS(
      "object-position",
      "20% 80%"
    )
    await expect(text.getByRole("link", { name: "Xem sofa" })).toHaveAttribute(
      "href",
      `${shop.origin}/danh-muc/sofa?xep=gia-tang`
    )
    const outside = text.getByRole("link", { name: "trang khác" })
    await expect(outside).toHaveAttribute("rel", "noopener")
    await expect(text.getByRole("link", { name: "gọi shop" })).toHaveAttribute(
      "href",
      "tel:0900000111"
    )

    await expect(cards(page)).toHaveCount(2)
    await expect(cards(page).first()).toContainText("Sofa Vàng")
    await expect(cards(page).first()).toContainText("2.000.000\u00A0₫")
    await expect(cards(page).last()).toContainText("Ghế Đang Giảm")
    await expect(cards(page).last()).toContainText("4.000.000\u00A0₫")
    await expect(text).not.toContainText("Món Đã Ẩn")
  })

  test("the newest twelve come first, the rest on the next page", async ({
    page,
  }) => {
    await page.goto(`${shop.origin}/bai-viet`)
    await expect(teasers(page)).toHaveText(
      Array.from({ length: 12 }, (_, index) => `Bài số ${12 - index}`)
    )
    await page.getByRole("link", { name: "Trang sau" }).click()
    await expect(page).toHaveURL(`${shop.origin}/bai-viet?trang=2`)
    await expect(teasers(page)).toHaveText(["Chọn sofa cho phòng nhỏ"])
    await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
      "href",
      `${shop.origin}/bai-viet?trang=2`
    )
    await page.goto(`${shop.origin}/bai-viet?trang=99`)
    await expect(page).toHaveURL(`${shop.origin}/bai-viet?trang=2`)
  })
})

test("the title, the cover, the text, the photos and the products share both edges", async ({
  page,
}) => {
  for (const width of [1920, 1440, 1280, 768, 390, 320]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.setViewportSize({ width, height: 900 })
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.goto(at(article))
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    const edges = await main(page)
      .locator("article")
      .evaluate((column) => {
        const { left, right } = column.getBoundingClientRect()
        const [header, cover, text] = [...column.children]
        const blocks = [
          header?.querySelector("h1"),
          cover,
          ...(text?.children ?? []),
          ...(text?.querySelectorAll("[data-slot=photo-figure] img") ?? []),
        ].filter((block) => block instanceof Element)
        return {
          cover: cover?.getBoundingClientRect().height ?? 0,
          width: right - left,
          names: blocks.map(({ tagName }) => tagName),
          starts: blocks.filter(
            (block) => Math.abs(block.getBoundingClientRect().left - left) > 1
          ).length,
          ends: blocks.filter(
            (block) =>
              block.tagName !== "H1" &&
              Math.abs(block.getBoundingClientRect().right - right) > 1
          ).length,
        }
      })
    expect(edges.names, `${width}`).toEqual(
      expect.arrayContaining(["H1", "FIGURE", "IMG", "P", "UL"])
    )
    expect(edges, `${width}`).toMatchObject({ starts: 0, ends: 0 })
    expect(edges.cover, `${width}`).toBeLessThanOrEqual(450)
    if (width >= 1280) expect(edges.width, `${width}`).toBe(896)
  }
})

test("Back returns to the page of the list and to the place in it", async ({
  page,
}) => {
  await page.goto(`${shop.origin}/bai-viet`, { waitUntil: "networkidle" })
  const next = page.getByRole("link", { name: "Trang sau" })
  await next.scrollIntoViewIfNeeded()
  const before = await page.evaluate(() => scrollY)
  expect(before).toBeGreaterThan(0)
  await next.click()
  await expect(teasers(page)).toHaveText(["Chọn sofa cho phòng nhỏ"])
  expect(await page.evaluate(() => scrollY)).toBe(0)
  await teasers(page).click()
  await expect(page).toHaveURL(at(article))
  await page.goBack()
  await expect(page).toHaveURL(`${shop.origin}/bai-viet?trang=2`)
  await page.goBack()
  await expect(teasers(page)).toHaveCount(12)
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(before)
})

test("a product that is hidden leaves the article, and the rest stays", async ({
  page,
}) => {
  await shop.sql("update variant set price = 2500000")
  await shop.sql(
    "update product set hidden_at = now() where slug = 'ghe-dang-giam'"
  )
  await page.goto(at(article))
  await expect(cards(page)).toHaveCount(1)
  await expect(cards(page)).toContainText("2.500.000\u00A0₫")
  await expect(main(page)).toContainText("Đoạn cuối sau các món.")
  await shop.sql(
    "update product set hidden_at = now() where slug = 'sofa-vang'"
  )
  await page.reload()
  await expect(main(page)).toContainText("Đoạn cuối sau các món.")
  await expect(cards(page)).toHaveCount(0)
})

test("a draft, a hidden article and one that was never there look the same", async ({
  page,
  request,
}) => {
  await page.goto(`${shop.origin}/bai-viet?trang=2`, {
    waitUntil: "networkidle",
  })
  const asked = page.waitForRequest(
    (sent) => sent.url().includes("_serverFn") && sent.url().includes(article)
  )
  await teasers(page).click()
  const call = await asked
  await expect(heading(page)).toHaveText("Chọn sofa cho phòng nhỏ")
  const headers = await call.allHeaders()
  const ask = async (slug: string) => {
    const response = await request.get(call.url().replace(article, slug), {
      headers,
    })
    return response.text()
  }
  expect(await ask(article)).toContain("Chọn sofa cho phòng nhỏ")

  const missing = await ask("khong-co")
  expect(missing).toContain("isNotFound")
  for (const slug of [draftArticle, hiddenArticle, "khong-co", "%00"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    const response = await page.goto(at(slug))
    expect(response?.status(), slug).toBe(404)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(heading(page)).toHaveText("Không tìm thấy trang")
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    expect(await page.content(), slug).not.toMatch(/Nội dung (nháp|ẩn)|Tóm tắt/)
  }
  expect(await ask(draftArticle)).toEqual(missing)
  expect(await ask(hiddenArticle)).toEqual(missing)
})

test("a machine reads what the article is about, and only shown ones are in the sitemap", async ({
  page,
  request,
}) => {
  const html = await (await request.get(at(article))).text()
  expect(html).toContain("application/ld+json")
  await page.goto(at(article))
  const title = "Chọn sofa cho phòng nhỏ"
  const description = `Tóm tắt: ${title}`
  expect(await page.title()).toBe(title)
  expect(await content(page, 'meta[name="description"]')).toBe(description)
  expect(await content(page, 'meta[property="og:type"]')).toBe("article")
  await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute(
    "href",
    at(article)
  )
  const image = (await content(page, 'meta[property="og:image"]')) ?? ""
  expect((await request.get(image)).status()).toBe(200)

  await shop.sql(
    "update post set published_at = '2026-05-01T00:00:00Z', updated_at = '2026-06-02T00:00:00Z' where slug = $1",
    article
  )
  await page.reload()
  const facts = await page
    .locator('script[type="application/ld+json"]')
    .textContent()
  expect(JSON.parse(facts ?? "")).toEqual({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description,
    image,
    datePublished: "2026-05-01T00:00:00.000Z",
    dateModified: "2026-06-02T00:00:00.000Z",
    publisher: {
      "@type": "Organization",
      name: "Khánh Linh",
      url: `${shop.origin}/`,
    },
  })

  const sitemap = await (await request.get(`${shop.origin}/sitemap.xml`)).text()
  expect(sitemap).toContain("/bai-viet<")
  expect(sitemap).toContain(`/bai-viet/${article}<`)
  expect(sitemap).not.toContain(draftArticle)
  expect(sitemap).not.toContain(hiddenArticle)
})

test("the header marks the guide on each of its pages, and the way back does not look like the open page", async ({
  page,
}) => {
  const inHeader = page
    .getByRole("banner")
    .getByRole("link", { name: "Cẩm nang" })
  await page.goto(shop.origin)
  await expect(inHeader).not.toHaveAttribute("aria-current")
  await inHeader.click()
  await expect(page).toHaveURL(`${shop.origin}/bai-viet`)
  await expect(inHeader).toHaveAttribute("aria-current", "page")
  await page.goto(at(article))
  await expect(inHeader).toHaveAttribute("aria-current", "page")
  await expect(
    main(page).getByRole("link", { name: "Cẩm nang" })
  ).not.toHaveAttribute("aria-current")
})

test("long words stay inside the page at 320 px, and an empty list says so", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const long = "dài".repeat(60)
  await shop.sql(
    `update post set title = $1, summary = $1,
      content = jsonb_build_object('type', 'doc', 'content', jsonb_build_array(
        jsonb_build_object('type', 'paragraph', 'content', jsonb_build_array(
          jsonb_build_object('type', 'text', 'text', $1::text)))))
    where slug = 'bai-12'`,
    long
  )
  for (const path of [
    "/bai-viet",
    "/bai-viet/bai-12",
    `/bai-viet/${article}`,
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(shop.origin + path)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    expect(await findTooWide(page), path).toEqual([])
  }
  await shop.sql("update post set hidden_at = now()")
  await page.goto(`${shop.origin}/bai-viet`)
  await expect(heading(page)).toHaveText("Chưa có bài viết nào")
  await expect(
    main(page).getByRole("link", { name: "Xem tất cả sản phẩm" })
  ).toHaveAttribute("href", "/danh-muc")
})
