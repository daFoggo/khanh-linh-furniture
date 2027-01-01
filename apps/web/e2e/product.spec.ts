import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { hidden, longName, onSale, sofa, soldOut } from "./helpers/products"
import { draft } from "./helpers/shop"

const at = (slug: string) => `/san-pham/${slug}`
const main = (page: Page) => page.getByRole("main")
const choice = (page: Page, name: string) =>
  main(page).getByRole("radio", { name })
const choose = (page: Page, name: string) =>
  main(page).locator("label").filter({ hasText: name }).click()
const price = (page: Page) => main(page).locator("[data-slot=price]").first()
const shownPhoto = (page: Page) =>
  main(page).locator("[data-slot=product-gallery-slide] img").first()

for (const part of ["below", "quick-ask"]) {
  test(`without the script of "${part}" the rest of the product page stays`, async ({
    page,
  }) => {
    let refused = 0
    await page.route(new RegExp(`/assets/${part}-[^/]+\\.js`), (route) => {
      refused += 1
      return route.abort()
    })
    const report = page.waitForRequest("**/api/browser-errors")
    await page.goto(at(sofa), { waitUntil: "networkidle" })
    expect(refused).toBeGreaterThan(0)
    await report
    await expect(
      page.getByRole("heading", { level: 1, name: "Sofa Nhiều Cỡ" })
    ).toBeVisible()
    await choose(page, "2m2")
    await expect(price(page)).toHaveText("12.000.000 ₫")
    await expect(
      main(page).getByRole("link", { name: /Zalo/ }).first()
    ).toBeVisible()
    await expect(
      main(page).getByRole("region", { name: "Trước khi bạn mua" })
    ).toHaveCount(part === "below" ? 0 : 1)
  })
}

test("colour and size change the price, the photo, the stock and the address", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  await expect(
    page.getByRole("heading", { level: 1, name: "Sofa Nhiều Cỡ" })
  ).toBeVisible()
  await expect(price(page)).toHaveText("4.000.000 ₫")
  await expect(shownPhoto(page)).toHaveAttribute("alt", "Vàng")
  await expect(main(page)).toContainText("Rộng 180 × sâu 90 × cao 80 cm")
  await expect(main(page)).toContainText("Giao và lắp trong nội thành: 300.000")

  await choose(page, "2m2")
  await expect(price(page)).toHaveText("12.000.000 ₫")
  await expect(main(page)).toContainText("Miễn phí giao và lắp")

  await choose(page, "Đen")
  await expect(price(page)).toHaveText("12.500.000 ₫")
  await expect(shownPhoto(page)).toHaveAttribute("alt", "Đen")
  await expect(main(page)).toContainText("Tạm hết")

  await choose(page, "1m8")
  await expect(main(page)).toContainText("Làm trong 15 đến 20 ngày.")
  await expect(page).toHaveURL(/\?mau=\d+&co=\d+$/)

  await page.reload({ waitUntil: "networkidle" })
  await expect(choice(page, "Đen")).toBeChecked()
  await expect(choice(page, "1m8")).toBeChecked()
  await expect(price(page)).toHaveText("10.500.000 ₫")
  expect(problems).toEqual([])
})

test("a pair that is not sold is locked with its reason, and another colour changes the size aloud", async ({
  page,
}) => {
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  await choose(page, "Xanh")
  await expect(choice(page, "2m2")).toBeChecked()
  await expect(choice(page, "1m8")).toBeDisabled()
  await expect(
    main(page).getByRole("group", { name: "Cỡ", exact: true })
  ).toHaveAccessibleDescription("Màu xanh không có cỡ 1m8.")
  await expect(
    main(page).getByRole("status").filter({ hasText: "đã chuyển" })
  ).toHaveText("Màu xanh không có cỡ 1m8, đã chuyển sang cỡ 2m2.")
})

test("navigating to the same product with another colour updates selection and clears the size notice", async ({
  page,
}) => {
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  await choose(page, "Xanh")
  await expect(choice(page, "Xanh")).toBeChecked()
  const blueUrl = page.url()
  await expect(
    main(page).getByRole("status").filter({ hasText: "đã chuyển" })
  ).toBeVisible()

  await page.getByRole("banner").getByRole("link", { name: "Tìm kiếm" }).click()
  const dialog = page.getByRole("dialog", { name: "Tìm kiếm" })
  await dialog.getByRole("searchbox").fill("Sofa Nhiều Cỡ")
  await dialog
    .getByRole("link", { name: /Sofa Nhiều Cỡ/ })
    .first()
    .click()

  await expect(page).not.toHaveURL(blueUrl)
  await expect(choice(page, "Vàng")).toBeChecked()
  await expect(price(page)).toHaveText("4.000.000 ₫")
  await expect(
    main(page).getByRole("status").filter({ hasText: "đã chuyển" })
  ).toHaveCount(0)
})

test("photos follow the colour, and a photo of no colour says which one it shows", async ({
  page,
}) => {
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  await expect(page.getByAltText("Trong phòng")).toHaveCount(1)
  await expect(page.getByAltText("Phòng xanh")).toHaveCount(0)
  await expect(main(page)).not.toContainText("ảnh chụp màu")
  await choose(page, "Xanh")
  await expect(page.getByAltText("Phòng xanh")).toHaveCount(1)
  await expect(
    main(page).locator("figure", { has: page.getByAltText("Trong phòng") })
  ).toContainText("Trong phòng, ảnh chụp màu vàng")
  await expect(
    main(page).locator("figure", { has: page.getByAltText("Phòng xanh") })
  ).not.toContainText("ảnh chụp màu")
})

test("the old photo stays until the new one can be drawn, the price does not wait", async ({
  page,
}) => {
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  const release = await holdRequests(page, "**/anh/**")
  await choose(page, "Đen")
  await expect(price(page)).toHaveText("10.500.000 ₫")
  await expect(shownPhoto(page)).toHaveAttribute("alt", "Vàng")
  release()
  await expect(shownPhoto(page)).toHaveAttribute("alt", "Đen")
})

test("the heart on the photo keeps the product after a reload", async ({
  page,
}) => {
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  const heart = main(page).getByRole("button", {
    name: "Lưu món Sofa Nhiều Cỡ",
  })
  await heart.click()
  await expect(heart).toHaveAttribute("aria-pressed", "true")
  await page.reload()
  await expect(heart).toHaveAttribute("aria-pressed", "true")
})

test("a small photo below brings its photo to the front", async ({ page }) => {
  await page.goto(at(sofa), { waitUntil: "networkidle" })
  const second = main(page).getByRole("button", { name: "Ảnh 2: Góc nghiêng" })
  await second.click()
  await expect(second).toHaveAttribute("aria-pressed", "true")
  await expect(
    main(page).locator("[data-slot=product-gallery-slide]").nth(1)
  ).toBeInViewport({ ratio: 0.5 })
})

test("a colour or size that is unknown opens the first one", async ({
  page,
}) => {
  for (const search of ["mau=xyz", "mau=999999", "mau=1e99&co=-1", "co=[]"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    const response = await page.goto(`${at(sofa)}?${search}`)
    expect(response?.status(), search).toBe(200)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(price(page), search).toHaveText("4.000.000 ₫")
  }
})

test("a product without a colour, sold out, on sale or with a very long name", async ({
  page,
}) => {
  await page.goto(at("sofa-vang"))
  await expect(main(page).getByRole("radio")).toHaveCount(0)
  await expect(main(page).getByText("Màu", { exact: true })).toHaveCount(0)

  await page.goto(at(soldOut))
  await expect(main(page).getByRole("radio")).toHaveCount(0)
  await expect(main(page)).toContainText("Màu cam")
  await expect(main(page)).toContainText("Tạm hết")
  await expect(
    main(page).locator("[data-slot=product-gallery] [data-slot=badge]")
  ).toHaveCount(0)
  await expect(price(page).locator("[data-slot=price-was]")).toHaveCount(0)
  await expect(main(page)).not.toContainText("Giảm 20%")

  await page.goto(at(onSale))
  await expect(price(page)).toContainText("4.000.000 ₫")
  await expect(price(page)).toContainText("5.000.000 ₫")
  await expect(main(page)).toContainText("Giảm 20%, bớt 1.000.000 ₫.")

  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto(at(longName))
  await expect(shownPhoto(page)).toBeVisible()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth)
  ).toBeLessThanOrEqual(320)
})

for (const slug of [draft, hidden, "khong-co", "%00", "a%2Fb"]) {
  test(`${slug} is not found`, async ({ page }) => {
    const response = await page.goto(at(slug))
    expect(response?.status()).toBe(404)
    await expect(page.getByRole("banner")).toBeVisible()
  })
}

test("a machine reads every choice: its price, stock, photo and an address that opens", async ({
  page,
}) => {
  await page.goto(at(sofa))
  const text = await page
    .locator('script[type="application/ld+json"]')
    .first()
    .textContent()
  const found = JSON.parse(text ?? "")
  expect(found).toMatchObject({
    "@type": "ProductGroup",
    name: "Sofa Nhiều Cỡ",
    productGroupID: expect.stringMatching(/^KL-\d{4}$/),
  })
  expect(found.image).toHaveLength(6)
  expect(found.hasVariant).toHaveLength(5)
  const dear = found.hasVariant[2]
  expect(dear).toMatchObject({
    name: "Sofa Nhiều Cỡ, Đen, 1m8",
    color: "Đen",
    offers: {
      price: 10_500_000,
      priceCurrency: "VND",
      availability: "https://schema.org/MadeToOrder",
    },
  })
  expect((await page.request.get(dear.image[0])).status()).toBe(200)
  await page.goto(dear.offers.url)
  await expect(price(page)).toHaveText("10.500.000 ₫")
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the page shows everything and a button opens another choice", async ({
    page,
  }) => {
    await page.goto(at(sofa))
    await expect(price(page)).toHaveText("4.000.000 ₫")
    await expect(shownPhoto(page)).toBeVisible()
    await expect(main(page)).toContainText("Tải trọng")
    await choose(page, "Đen")
    await page.getByRole("button", { name: "Xem lựa chọn này" }).click()
    await expect(price(page)).toHaveText("10.500.000 ₫")
    await expect(shownPhoto(page)).toHaveAttribute("alt", "Đen")
  })

  test("one sentence under the name says what the product is", async ({
    page,
  }) => {
    const sentence = main(page).locator("h1 + p")
    await page.goto(at(sofa))
    await expect(sentence).toHaveText(
      "Bàn gỗ, rộng 180 × sâu 90 × cao 80 cm, 3 màu, giá từ 4.000.000 ₫. Có sẵn, giao và lắp tận nhà."
    )
    await page.goto(at(soldOut))
    await expect(sentence).toHaveText(
      "Ghế gỗ, rộng 80 × sâu 80 × cao 80 cm, giá 1.992.000 ₫. Hết hàng."
    )
    await page.goto(at("tab-go"))
    await expect(sentence).toHaveText(/^Gỗ, rộng\s80/)
  })
})
