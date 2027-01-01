import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { openShop } from "./helpers/own-shop"
import type { OwnShop } from "./helpers/own-shop"

test.describe.configure({ mode: "default" })

let shop: OwnShop
test.beforeAll(async () => {
  shop = await openShop("homeShop")
  await shop.sql(`insert into showroom (name, address, position, hidden_at)
    values ('Hà Nội', '1 Phố Thử', 0, null), ('Huế', '2 Phố Thử', 1, now())`)
  await shop.putOnSale(20, ["ghe-canh", "tu-nhap"])
  await shop.putOnSale(35, ["ban-tron", "den-xanh"])
  await shop.sellOut("den-xanh")
  await shop.fillRoom("phong-khach", ["sofa-vang", "giuong-go"], [])
  await shop.sql(`insert into room (slug, name, alt, photo_id, position)
    select 'goc-doc-sach', 'Góc đọc sách', 'Góc đọc sách', photo_id, 1 from room`)
  await shop.fillRoom("goc-doc-sach", ["tab-go"], [])
})
test.afterAll(() => shop.close())

const main = (page: Page) => page.getByRole("main")
const blocks = (page: Page) => main(page).locator("section h2")
const block = (page: Page, name: string) =>
  main(page).getByRole("region", { name })

const setBest = (isBest: boolean) =>
  shop.sql(
    "update product set best_seller = $1 where slug in ('sofa-hai-mau', 'sofa-het-den')",
    isBest
  )

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the home page shows the goods, the sale, the rooms and the promises", async ({
    page,
  }) => {
    await page.goto(shop.origin)
    await expect(blocks(page)).toHaveText([
      "Bạn đang tìm món nào?",
      "Đang bán chạy",
      "5 món đang giảm giá",
      "Mua theo phòng",
      "Trước khi bạn mua",
    ])
    await expect(block(page, "Bạn đang tìm món nào?")).toContainText(
      "Khánh Linh bán sofa, bàn ghế, giường, tủ và đèn."
    )

    const sale = block(page, "5 món đang giảm giá")
    await expect(sale.getByRole("listitem")).toHaveCount(3)
    await expect(sale.getByRole("listitem").first()).toContainText("Bàn Tròn")
    await expect(sale.getByRole("listitem").first()).toContainText(
      "1.300.000\u00A0₫"
    )
    await expect(sale.getByRole("listitem").nth(1)).toContainText("Ghế Cánh")
    await expect(main(page)).not.toContainText("Tủ Nháp")

    const promises = block(page, "Trước khi bạn mua")
    await expect(promises).toContainText("Giao trong 2 đến 4 ngày làm việc")
    await expect(promises).toContainText("Hà Nội. Mở 9:00 đến 20:30")
    await expect(promises).not.toContainText("Huế")

    const best = block(page, "Đang bán chạy")
    await expect(best.getByRole("link", { name: "Ghế Đen" })).toHaveAttribute(
      "href",
      "/san-pham/ghe-den"
    )
    const rooms = block(page, "Mua theo phòng")
    await expect(rooms).toContainText("Cả 2 món4.000.000\u00A0₫")
    await rooms.getByRole("link", { name: "Góc đọc sách", exact: true }).click()
    await expect(
      rooms.getByRole("link", { name: "Góc đọc sách", exact: true })
    ).toHaveAttribute("aria-current", "page")
    await expect(rooms).toContainText("Tab Gỗ")
    await expect(rooms).not.toContainText("Giường Gỗ")

    await rooms.getByRole("link", { name: "Phòng khách", exact: true }).click()
    await rooms.getByRole("link", { name: "Xem riêng phòng khách" }).click()
    await expect(page).toHaveURL(`${shop.origin}/theo-phong/phong-khach`)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Phòng khách"
    )
  })
})

test("the name of the chosen room stays on one line on the narrowest phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto(shop.origin)
  await page.evaluate(() => document.fonts.ready)
  const chosen = block(page, "Mua theo phòng").locator(
    "[data-slot=section-choice][aria-current]"
  )
  await expect(chosen).toHaveText("Phòng khách")
  const box = await chosen.boundingBox()
  expect(box?.height).toBeLessThanOrEqual(44)
})

test("a block without anything to show is gone, with its title", async ({
  page,
}) => {
  await shop.sql("update promotion set hidden_at = now()")
  await shop.sql("update room set hidden_at = now()")
  await shop.sql("update product set best_seller = false")
  await shop.sql("update showroom set hidden_at = now()")
  await shop.setPolicy({ depositPercent: 0, freeShippingFrom: 0 })
  await page.goto(shop.origin)
  await expect(blocks(page)).toHaveText([
    "Bạn đang tìm món nào?",
    "Trước khi bạn mua",
  ])
  await expect(main(page)).not.toContainText("Phòng khách")
  await expect(main(page)).not.toContainText("showroom")
  await expect(main(page)).toContainText("Không cần đặt cọc")
  await expect(main(page)).toContainText("Miễn phí giao và lắp.")
})

test("a sale page without goods says so and stays out of search engines", async ({
  page,
}) => {
  await shop.sql("update promotion set hidden_at = now()")
  const address = "/danh-muc/dang-giam"
  await page.goto(`${shop.origin}${address}`)
  await expect(main(page)).toContainText("Hiện không có món nào giảm giá")
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex"
  )
  const sitemap = await page.request.get(`${shop.origin}/sitemap.xml`)
  expect(await sitemap.text()).not.toContain(address)
})

test("a card names its colour only when the page would open another", async ({
  page,
}) => {
  await setBest(true)
  try {
    await page.goto(shop.origin)
    const best = block(page, "Đang bán chạy")
    await expect(
      best.getByRole("link", { name: "Sofa Hai Màu" })
    ).toHaveAttribute("href", "/san-pham/sofa-hai-mau")
    await expect(
      best.getByRole("link", { name: "Sofa Hết Đen" })
    ).toHaveAttribute("href", /^\/san-pham\/sofa-het-den\?mau=\d+$/)
  } finally {
    await setBest(false)
  }
})

test("an unknown room in the address opens the home page", async ({ page }) => {
  await page.goto(`${shop.origin}/?phong=khong-co`)
  await expect(page).toHaveURL(`${shop.origin}/`)
})

test("a shop without goods still opens", async ({ page }) => {
  await shop.sql("update product set hidden_at = now()")
  await shop.sql("update room set hidden_at = now()")
  const response = await page.goto(shop.origin)
  expect(response?.status()).toBe(200)
  await expect(blocks(page)).toHaveText(["Trước khi bạn mua"])
})

test("the prices of the first tiles stand on one line beside a price with many choices", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await shop.sql("update promotion set hidden_at = now()")
  await shop.sql(
    "update product set hidden_at = case when slug in ('sofa-hai-mau', 'ghe-canh', 'giuong-go') then null else now() end"
  )
  const row = main(page).locator("[data-slot=feature-row]").first()
  for (const width of [320, 390, 768, 1024, 1280]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.setViewportSize({ width, height: 900 })
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.goto(shop.origin)
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await expect(row.locator("[data-slot=price-from]")).toHaveCount(1)
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    const tops = await row
      .locator("[data-slot=price]")
      .evaluateAll((prices) =>
        prices.map((price) => Math.round(price.getBoundingClientRect().top))
      )
    expect(tops.length, `${width}`).toBeGreaterThan(1)
    expect(new Set(tops).size, `${width}: ${tops.join(", ")}`).toBe(1)
  }
})
