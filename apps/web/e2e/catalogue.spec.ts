import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import { cheaper, longName, startSale } from "./helpers/shop"

const names = (page: Page) =>
  page.getByRole("list").getByRole("heading", { level: 3 })
const card = (page: Page, name: string) =>
  page.getByRole("listitem").filter({
    has: page.getByRole("heading", { level: 3, name, exact: true }),
  })
const choice = (page: Page, name: string) =>
  page.getByRole("main").getByRole("link", { name, exact: true })
const sort = (page: Page) => page.getByRole("combobox", { name: "Sắp xếp" })

test("one variant has to fit the colour and the price, and the card shows its price", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await expect(names(page)).toHaveText([
    "Sofa Vàng",
    "Sofa Hai Màu",
    "Sofa Hết Đen",
    "Sofa Biển",
    longName,
    "Sofa Cạn",
  ])
  await expect(card(page, "Sofa Hai Màu")).toContainText("Từ4.000.000")
  await expect(card(page, "Sofa Cạn")).toContainText("Tạm hết")

  await choice(page, "Đen").click()
  await expect(page).toHaveURL("/danh-muc/sofa?mau=den")
  await expect(names(page)).toHaveText([longName, "Sofa Hai Màu", "Sofa Cạn"])
  await expect(card(page, "Sofa Hai Màu")).toContainText("6.000.000")
  await expect(card(page, "Sofa Hai Màu")).not.toContainText("Từ")
  await expect(choice(page, "Đen")).toHaveAttribute("aria-current", "true")

  await page.goto("/danh-muc/sofa?mau=den&gia=3-5")
  await expect(page.getByRole("main")).toContainText(
    "Không có món nào khớp bộ lọc"
  )
  await page
    .getByRole("main")
    .getByRole("link", { name: "Bỏ lọc" })
    .last()
    .click()
  await expect(page).toHaveURL("/danh-muc/sofa")
  expect(problems).toEqual([])
})

test("filters and the order live in the address, and Back returns to them", async ({
  page,
}) => {
  await page.goto("/danh-muc?trang=2", { waitUntil: "networkidle" })
  await choice(page, "Kem").click()
  await expect(page).toHaveURL("/danh-muc?mau=kem")
  await sort(page).selectOption("Giá cao trước")
  await expect(page).toHaveURL("/danh-muc?mau=kem&xep=gia-giam")
  await expect(names(page)).toHaveText(["Sofa Hết Đen", "Sofa Hai Màu"])
  await page.reload({ waitUntil: "networkidle" })
  await expect(sort(page)).toHaveValue("gia-giam")
  await expect(choice(page, "Kem")).toHaveAttribute("aria-current", "true")

  await page.getByRole("link", { name: "Sofa Hai Màu" }).click()
  await expect(page).toHaveURL(/san-pham/)
  await page.goBack()
  await expect(page).toHaveURL("/danh-muc?mau=kem&xep=gia-giam")
  await expect(names(page)).toHaveText(["Sofa Hết Đen", "Sofa Hai Màu"])
})

test("a card photo opens quick view without leaving the list", async ({
  page,
}) => {
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await page
    .getByRole("button", { name: "Xem nhanh Sofa Vàng", exact: true })
    .click()
  await expect(page.getByRole("dialog", { name: "Sofa Vàng" })).toBeVisible()
  await expect(page).toHaveURL("/danh-muc/sofa")
})

test("a choice that leads nowhere cannot be taken", async ({ page }) => {
  await page.goto("/danh-muc/sofa?gia=10-20", { waitUntil: "networkidle" })
  await expect(names(page)).toHaveText(["Sofa Biển", longName])
  const locked = page
    .getByRole("main")
    .getByRole("link", { name: "Kem", disabled: true })
  await expect(locked).toHaveCount(1)
  await expect(locked).not.toHaveAttribute("href")
})

test("on a phone the filters open in a drawer, and what is chosen stays in sight", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  const open = page.getByRole("button", { name: "Lọc", exact: true })
  await expect(choice(page, "Đen")).toBeHidden()
  await open.click()
  const drawer = page.getByRole("dialog", { name: "Lọc món" })
  const show = drawer.getByRole("button", { name: /^Xem \d+ món$/ })
  const before = (await show.textContent()) ?? ""
  await drawer.getByRole("link", { name: "Đen" }).click()
  await expect(page).toHaveURL("/danh-muc/sofa?mau=den")
  await expect(drawer).toBeVisible()
  await expect(show).not.toHaveText(before)
  const shown = Number(/\d+/.exec((await show.textContent()) ?? "")?.[0])
  await show.click()
  await expect(drawer).toBeHidden()
  await expect(open).toBeFocused()
  await expect(names(page)).toHaveCount(shown)
  await page.getByRole("link", { name: "Bỏ lọc: Đen" }).click()
  await expect(page).toHaveURL("/danh-muc/sofa")
})

test("when the drawer cannot be loaded, the filters stand on the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route(/filter-drawer.*\.js/, (route) => route.abort())
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await page.getByRole("button", { name: "Lọc", exact: true }).click()
  await choice(page, "Đen").click()
  await expect(page).toHaveURL("/danh-muc/sofa?mau=den")
})

test("odd values in the address are left out, and a page past the end is the last one", async ({
  page,
}) => {
  for (const [asked, shown] of [
    ["/danh-muc/sofa?mau=xyz&gia=abc&xep=1", "/danh-muc/sofa"],
    ["/danh-muc/sofa?gia=10-5&trang=0", "/danh-muc/sofa"],
    ["/danh-muc/khac?trang=99999999999", "/danh-muc/khac?trang=2"],
    ["/danh-muc/sofa?trang=7", "/danh-muc/sofa"],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    const response = await page.goto(asked)
    expect(response?.status(), asked).toBe(200)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page, asked).toHaveURL(shown)
  }
})

const headOf = async (page: Page) => ({
  robots: await page.locator('meta[name="robots"]').getAttribute("content"),
  canonical: await page
    .locator('link[rel="canonical"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
})

test("only a page without filters stands for itself in a search engine", async ({
  page,
  baseURL,
}) => {
  for (const [asked, canonical] of [
    ["/danh-muc/khac", "/danh-muc/khac"],
    ["/danh-muc/khac?trang=2", "/danh-muc/khac?trang=2"],
    ["/danh-muc/khac?trang=2&xep=gia-tang", "/danh-muc/khac"],
    ["/danh-muc/sofa?mau=den", "/danh-muc/sofa"],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(asked)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    expect(await headOf(page), asked).toEqual({
      robots: "index, follow, max-image-preview:large",
      canonical: [`${baseURL}${canonical}`],
    })
  }
})

test("a kind without goods says so and stays out of search engines, an unknown one is not found", async ({
  page,
}) => {
  expect((await page.goto("/danh-muc/tu"))?.status()).toBe(200)
  await expect(page.getByRole("main")).toContainText("Chưa có món nào")
  expect(await headOf(page)).toEqual({ robots: "noindex", canonical: [] })
  expect((await page.goto("/danh-muc/khong-co"))?.status()).toBe(404)
})

test("a new sale enters the sale page, and the sitemap has that page", async ({
  page,
}) => {
  const address = "/danh-muc/dang-giam"
  await page.goto(address)
  await expect(card(page, cheaper.name)).toHaveCount(0)

  const stop = await startSale(cheaper.slug, 20)
  try {
    await page.reload()
    await expect(card(page, cheaper.name)).toContainText("−20%")
    await expect(card(page, cheaper.name)).toContainText("800.000")
    const sitemap = await page.request.get("/sitemap.xml")
    expect(await sitemap.text()).toContain(address)
  } finally {
    await stop()
  }
})

for (const width of [1440, 390])
  test.describe(`without JavaScript at ${width} px`, () => {
    test.use({
      javaScriptEnabled: false,
      viewport: { width, height: 844 },
    })

    test("a visitor filters, sorts and turns the page", async ({ page }) => {
      await page.goto("/danh-muc/sofa")
      await choice(page, "Đen").click()
      await expect(page).toHaveURL("/danh-muc/sofa?mau=den")
      await sort(page).selectOption("Giá thấp trước")
      await page.getByRole("button", { name: "Sắp xếp" }).click()
      await expect(names(page)).toHaveText([
        "Sofa Hai Màu",
        longName,
        "Sofa Cạn",
      ])
      await expect(choice(page, "Đen")).toHaveAttribute("aria-current", "true")

      await page.goto("/danh-muc/khac")
      await page.getByRole("link", { name: "Trang sau" }).click()
      await expect(page).toHaveURL("/danh-muc/khac?trang=2")
      await expect(names(page).first()).toBeVisible()
    })
  })

test("a card opens the colour it shows, and names it only when the page would open another", async ({
  page,
}) => {
  const link = (name: string) =>
    card(page, name).getByRole("link", { name, exact: true })
  const colour = (name: string) =>
    page.getByRole("main").getByRole("radio", { name })
  await page.goto("/danh-muc/sofa")
  await expect(link("Sofa Hai Màu")).toHaveAttribute(
    "href",
    "/san-pham/sofa-hai-mau"
  )
  await link("Sofa Hết Đen").click()
  await expect(page).toHaveURL(/\/san-pham\/sofa-het-den\?mau=\d+$/)
  await expect(colour("Đen")).toBeChecked()

  await page.goto("/danh-muc/sofa?mau=den")
  await link("Sofa Hai Màu").click()
  await expect(page).toHaveURL(/\/san-pham\/sofa-hai-mau\?mau=\d+$/)
  await expect(colour("Đen")).toBeChecked()
})

const sum = (page: Page) =>
  page.getByRole("main").getByText(/^\d+ (mẫu|món nội thất) .+, giá .+₫\.$/)
const questions = [
  ["sofa", "Chọn sofa thế nào cho vừa phòng?", "Đo bức tường sẽ kê"],
  ["ghe", "Ghế cao bao nhiêu thì vừa bàn?", "25–30 cm"],
  ["ban", "Chọn bàn cỡ nào cho đủ người?", "60 cm cạnh bàn"],
  ["giuong", "Kê giường cần chừa bao nhiêu chỗ?", "đúng cỡ nệm"],
  ["den", "Treo đèn thả cao bao nhiêu?", "70–80 cm"],
] as const

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  for (const [kind, question, answer] of questions)
    test(`the kind ${kind} has its prices, a question and an answer under the list`, async ({
      page,
    }) => {
      await page.goto(`/danh-muc/${kind}`)
      await expect(sum(page)).toBeVisible()
      const block = page.getByRole("main").getByRole("region", {
        name: question,
      })
      await expect(block.getByRole("heading", { level: 2 })).toHaveText(
        question
      )
      await expect(block).toContainText(answer)
    })

  test("the kind for the rest has its prices only, and no kind has the text on another page or in a filtered or sorted list", async ({
    page,
  }) => {
    await page.goto("/danh-muc/khac")
    await expect(sum(page)).toContainText("món nội thất khác")
    await expect(
      page.getByRole("main").getByRole("heading", { level: 2 })
    ).toHaveText(["Danh sách sản phẩm", "Mua theo phòng"])
    for (const address of [
      "/danh-muc/khac?trang=2",
      "/danh-muc/sofa?mau=den",
      "/danh-muc/sofa?gia=10-20",
      "/danh-muc/sofa?xep=gia-tang",
      "/danh-muc",
      "/danh-muc/ban-chay",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await page.goto(address)
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await expect(names(page).first()).toBeVisible()
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await expect(sum(page), address).toHaveCount(0)
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await expect(
        page.getByRole("heading", { name: /\?$/ }),
        address
      ).toHaveCount(0)
    }
  })

  test("a kind leads to the articles that show its goods", async ({ page }) => {
    await page.goto("/danh-muc/sofa")
    await expect(
      page.getByRole("heading", { level: 3, name: "Đọc thêm trước khi chọn" })
    ).toBeVisible()
    await page
      .getByRole("main")
      .getByRole("link", { name: "Chọn sofa cho phòng nhỏ" })
      .click()
    await expect(page).toHaveURL("/bai-viet/chon-sofa-phong-nho")
    await page.goto("/danh-muc/giuong")
    await expect(
      page.getByRole("heading", { name: "Đọc thêm trước khi chọn" })
    ).toHaveCount(0)
  })
})

test("without the script of the text below it a list stays", async ({
  page,
}) => {
  let refused = 0
  await page.route(/\/assets\/about-kind-[^/]+\.js/, (route) => {
    refused += 1
    return route.abort()
  })
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  expect(refused).toBeGreaterThan(0)
  await expect(names(page)).toHaveCount(6)
  await expect(sum(page)).toHaveCount(0)
})
