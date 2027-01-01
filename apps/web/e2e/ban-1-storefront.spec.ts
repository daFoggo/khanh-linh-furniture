import { expect, request as apiRequest, test } from "@playwright/test"
import type { Locator, Page, Request } from "@playwright/test"

import { originOf } from "./helpers/ports"
import { hidden, sofa } from "./helpers/products"
import { draft } from "./helpers/shop"

const site = originOf("web")
const names = (page: Page) =>
  page.getByRole("list").getByRole("heading", { level: 3 })
const card = (page: Page, name: string) =>
  page.getByRole("listitem").filter({
    has: page.getByRole("heading", { level: 3, name, exact: true }),
  })
const main = (page: Page) => page.getByRole("main")
const choose = (page: Page, name: string) =>
  main(page).locator("label").filter({ hasText: name }).click()

function decodeEntities(text: string) {
  return text
    .replaceAll("&nbsp;", "\u00A0")
    .replaceAll("&#160;", "\u00A0")
    .replaceAll("&#xA0;", "\u00A0")
    .replaceAll("&#xa0;", "\u00A0")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&amp;", "&")
}

test("robots.txt allows crawling and names the sitemap", async ({
  request,
}) => {
  const response = await request.get("/robots.txt")
  expect(response.status()).toBe(200)
  expect(response.headers()["content-type"]).toContain("text/plain")
  const lines = (await response.text()).replaceAll("\r\n", "\n").split("\n")
  expect(lines).toContain("User-agent: *")
  expect(lines).toContain("Disallow:")
  expect(lines.filter((line) => /^Disallow:\s*\S/i.test(line))).toEqual([])
  expect(lines).toContain(`Sitemap: ${site}/sitemap.xml`)
})

test.describe("without JavaScript: catalogue and product names and prices", () => {
  test.use({ javaScriptEnabled: false })

  test("catalogue shows names and prices without JavaScript", async ({
    page,
  }) => {
    await page.goto("/danh-muc/sofa")
    await expect(card(page, "Sofa Vàng")).toContainText("2.000.000 ₫")
    await expect(card(page, "Sofa Hai Màu")).toContainText("Từ4.000.000 ₫")
    await expect(card(page, "Sofa Biển")).toContainText("12.000.000 ₫")

    await page.goto("/danh-muc")
    await expect(card(page, "Sofa Vàng")).toContainText("Sofa Vàng")
    await expect(card(page, "Sofa Vàng")).toContainText("2.000.000 ₫")
  })

  test("product page shows name and price without JavaScript", async ({
    page,
  }) => {
    await page.goto(`/san-pham/${sofa}`)
    await expect(
      page.getByRole("heading", { level: 1, name: "Sofa Nhiều Cỡ" })
    ).toBeVisible()
    await expect(main(page).locator("[data-slot=price]").first()).toHaveText(
      "4.000.000 ₫"
    )
  })
})

test("clicking a price filter keeps gia across reload and Back, and narrows card prices", async ({
  page,
}) => {
  await page.goto("/tim-kiem?q=sofa", { waitUntil: "networkidle" })
  await expect(card(page, "Sofa Nhiều Cỡ")).toContainText("Từ4.000.000 ₫")

  const priceGroup = main(page).getByRole("group", { name: "Giá" })
  const chip = priceGroup.getByRole("link", {
    name: "9 đến 20 triệu",
    exact: true,
  })
  await chip.click()
  await expect(page).toHaveURL("/tim-kiem?q=sofa&gia=9-20")
  await expect(chip).toHaveAttribute("aria-current", "true")
  await expect(card(page, "Sofa Nhiều Cỡ")).toContainText("Từ10.500.000 ₫")
  await expect(card(page, "Sofa Vàng")).toHaveCount(0)

  await page.reload({ waitUntil: "networkidle" })
  await expect(page).toHaveURL("/tim-kiem?q=sofa&gia=9-20")
  await expect(chip).toHaveAttribute("aria-current", "true")
  await expect(card(page, "Sofa Nhiều Cỡ")).toContainText("Từ10.500.000 ₫")

  await page.getByRole("link", { name: "Sofa Nhiều Cỡ" }).click()
  await expect(page).toHaveURL(new RegExp(`/san-pham/${sofa}`))
  await page.goBack()
  await expect(page).toHaveURL("/tim-kiem?q=sofa&gia=9-20")
  await expect(chip).toHaveAttribute("aria-current", "true")
  await expect(card(page, "Sofa Nhiều Cỡ")).toContainText("Từ10.500.000 ₫")

  await page.goto("/danh-muc/sofa?gia=5-10", { waitUntil: "networkidle" })
  await expect(names(page)).toHaveText([
    "Sofa Hai Màu",
    "Sofa Hết Đen",
    "Sofa Cạn",
  ])
  await expect(card(page, "Sofa Hai Màu")).toContainText("6.000.000 ₫")
  await expect(card(page, "Sofa Hai Màu")).not.toContainText("Từ")
})

test("search text q survives reload and Back", async ({ page }) => {
  await page.goto("/tim-kiem", { waitUntil: "networkidle" })
  const box = main(page).getByRole("searchbox")
  const submit = main(page).getByRole("button", { name: "Tìm", exact: true })

  await box.fill("sofa")
  await submit.click()
  await expect(page).toHaveURL("/tim-kiem?q=sofa")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tìm “sofa”" })
  ).toBeVisible()
  await expect(box).toHaveValue("sofa")
  await expect(card(page, "Sofa Vàng")).toBeVisible()
  await expect(card(page, "Sofa Hai Màu")).toBeVisible()

  await page.reload({ waitUntil: "networkidle" })
  await expect(page).toHaveURL("/tim-kiem?q=sofa")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tìm “sofa”" })
  ).toBeVisible()
  await expect(box).toHaveValue("sofa")
  await expect(card(page, "Sofa Vàng")).toBeVisible()
  await expect(card(page, "Sofa Hai Màu")).toBeVisible()

  await page.getByRole("link", { name: "Sofa Vàng" }).click()
  await expect(page).toHaveURL("/san-pham/sofa-vang")
  await page.goBack()
  await expect(page).toHaveURL("/tim-kiem?q=sofa")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tìm “sofa”" })
  ).toBeVisible()
  await expect(box).toHaveValue("sofa")
  await expect(card(page, "Sofa Vàng")).toBeVisible()

  await box.fill("đèn")
  await submit.click()
  await expect(page).toHaveURL("/tim-kiem?q=%C4%91%C3%A8n")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tìm “đèn”" })
  ).toBeVisible()
  await expect(card(page, "Đèn Xanh")).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL("/tim-kiem?q=sofa")
  await expect(
    page.getByRole("heading", { level: 1, name: "Tìm “sofa”" })
  ).toBeVisible()
  await expect(box).toHaveValue("sofa")
  await expect(card(page, "Sofa Vàng")).toBeVisible()
})

const codeFact = (page: Page): Locator =>
  main(page)
    .locator("[data-slot=fact]", {
      has: page.locator("dt", { hasText: "Mã món" }),
    })
    .locator("dd")

test("choosing colour and size changes dimensions, and KL-0001 shows in the page", async ({
  page,
}) => {
  await page.goto("/san-pham/sofa-vang", { waitUntil: "networkidle" })
  await expect(codeFact(page)).toHaveText("KL-0001")

  await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
  const text = await page
    .locator('script[type="application/ld+json"]')
    .textContent()
  const jsonLd: unknown = JSON.parse(text ?? "{}")
  const sku =
    typeof jsonLd === "object" &&
    jsonLd !== null &&
    "sku" in jsonLd &&
    typeof jsonLd.sku === "string"
      ? jsonLd.sku
      : ""
  await expect(codeFact(page)).toHaveText(/^KL-\d{4}$/)
  await expect(codeFact(page)).toHaveText(sku)

  const points = main(page).locator(
    "[data-slot=feature-panel] [data-slot=points]"
  )
  await expect(points).toContainText("Rộng 180 × sâu 90 × cao 80 cm")
  await expect(points).not.toContainText("Rộng 220")

  await choose(page, "2m2")
  await expect(points).toContainText("Rộng 220 × sâu 90 × cao 80 cm")
  await expect(points).not.toContainText("Rộng 180")

  await choose(page, "Đen")
  await choose(page, "1m8")
  await expect(points).toContainText("Rộng 180 × sâu 90 × cao 80 cm")

  await choose(page, "Xanh")
  await expect(points).toContainText("Rộng 220 × sâu 90 × cao 80 cm")
})

test("neither draft nor hidden product shows in /tim-kiem", async ({
  page,
}) => {
  await page.goto(`/tim-kiem?q=${encodeURIComponent("Tủ Nháp")}`)
  await expect(main(page)).toContainText("0 món")
  await expect(main(page)).toContainText("Không tìm thấy món nào")
  await expect(card(page, "Tủ Nháp")).toHaveCount(0)

  await page.goto(`/tim-kiem?q=${encodeURIComponent("Món Đã Ẩn")}`)
  await expect(main(page)).toContainText("0 món")
  await expect(main(page)).toContainText("Không tìm thấy món nào")
  await expect(card(page, "Món Đã Ẩn")).toHaveCount(0)

  await page.goto("/tim-kiem?q=sofa")
  await expect(card(page, "Sofa Vàng")).toBeVisible()
  await expect(main(page)).not.toContainText("Món Đã Ẩn")
})

test("logged-out calls of product, catalogue and search server functions return no draft or hidden product", async ({
  page,
  baseURL,
}) => {
  const calledFor = (words: string) =>
    page.waitForRequest(
      (call) =>
        call.method() === "GET" &&
        call.url().includes("/_serverFn/") &&
        call.url().includes(words)
    )

  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  const product = calledFor("sofa-vang")
  await page
    .getByRole("button", { name: "Xem nhanh Sofa Vàng", exact: true })
    .click()

  await page.goto("/danh-muc", { waitUntil: "networkidle" })
  const suggestions = calledFor("sofa")
  await page.getByRole("banner").getByRole("link", { name: "Tìm kiếm" }).click()
  await page
    .getByRole("dialog", { name: "Tìm kiếm" })
    .getByRole("searchbox")
    .fill("sofa")
  await suggestions

  await page.goto("/tim-kiem", { waitUntil: "networkidle" })
  const catalogue = calledFor("sofa")
  await main(page).getByRole("searchbox").fill("sofa")
  await main(page).getByRole("button", { name: "Tìm", exact: true }).click()

  const api = await apiRequest.newContext({ baseURL })
  const answerTo = async (made: Promise<Request>, was: string, now: string) => {
    const call = await made
    const { cookie: _cookie, host: _host, ...headers } = call.headers()
    const answer = await api.get(
      call.url().replaceAll(was, encodeURIComponent(now)),
      { headers: { ...headers, origin: site } }
    )
    return answer.text()
  }
  try {
    for (const [slug, name] of [
      ["sofa-vang", "Sofa Vàng"],
      [draft, "Tủ Nháp"],
      [hidden, "Món Đã Ẩn"],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one product after the other
      const answers = await Promise.all([
        answerTo(product, "sofa-vang", slug),
        answerTo(suggestions, "sofa", name),
        answerTo(catalogue, "sofa", name),
      ])
      const shown = answers.map((body) => body.includes(name))
      const isForSale = slug === "sofa-vang"
      expect(shown, name).toEqual([isForSale, isForSale, isForSale])
      expect(answers[0].includes("isNotFound"), name).toBe(!isForSale)
    }
  } finally {
    await api.dispose()
  }
})

test("product page HTML includes title and description", async ({
  request,
  page,
}) => {
  const expectedTitle = "Sofa Nhiều Cỡ | Khánh Linh"
  const expectedDescription =
    "Sofa Nhiều Cỡ, Gỗ. Kích thước Rộng\u00A0180 × sâu\u00A090 × cao\u00A080\u00A0cm. Xem ảnh, giá và hỏi shop qua Zalo."

  const response = await request.get(`/san-pham/${sofa}`)
  expect(response.status()).toBe(200)
  const html = await response.text()
  expect(html).toContain(`<title>${expectedTitle}</title>`)

  const metaTag = /<meta\b[^>]*\bname="description"[^>]*>/i.exec(html)?.[0]
  expect(metaTag).toBeDefined()
  const contentMatch = /\bcontent="([^"]*)"/i.exec(metaTag ?? "")?.[1]
  expect(decodeEntities(contentMatch ?? "")).toBe(expectedDescription)

  await page.goto(`/san-pham/${sofa}`)
  await expect(page).toHaveTitle(expectedTitle)
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    expectedDescription
  )
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    expectedTitle
  )
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    expectedDescription
  )
})
