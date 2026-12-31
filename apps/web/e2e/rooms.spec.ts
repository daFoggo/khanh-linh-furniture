import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { openShop } from "./helpers/own-shop"
import type { OwnShop } from "./helpers/own-shop"

test.describe.configure({ mode: "default" })

let shop: OwnShop
test.beforeAll(async () => {
  shop = await openShop("roomsShop")
  await shop.sql(`insert into room (slug, name, position, hidden_at, photo_id, alt, focus_x, focus_y)
    select added.*, photo_id, alt, focus_x, focus_y
    from room, (values ('phong-ngu', 'Phòng ngủ', 1, null), ('phong-an', 'Phòng ăn', 2, now())) as added`)
  await shop.fillRoom(
    "phong-khach",
    ["sofa-vang", "ghe-canh", "ban-tron", "tu-nhap"],
    ["den-xanh", "tab-go"]
  )
  await shop.fillRoom("phong-ngu", ["giuong-go"], [])
  await shop.sellOut("ghe-canh")
  await shop.sql(`with large as (
      insert into size (product_id, name, width, depth, height, position)
      select id, 'Lớn', 90, 90, 90, 1 from product where slug = 'ban-tron'
      returning id, product_id
    )
    insert into variant (product_id, size_id, price, stock)
    select product_id, id, 3000000, 'in-stock' from large`)
})
test.afterAll(() => shop.close())

const main = (page: Page) => page.getByRole("main")
const heading = (page: Page) => page.getByRole("heading", { level: 1 })
const chosen = (page: Page) =>
  page
    .getByRole("navigation", { name: "Chọn phòng" })
    .locator('[aria-current="page"]')
const canonical = (page: Page) => page.locator('head link[rel="canonical"]')

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("a room shows its goods, and adds up those still for sale", async ({
    page,
  }) => {
    await page.goto(`${shop.origin}/theo-phong/phong-khach`)
    await expect(heading(page)).toHaveText("Phòng khách")
    await expect(main(page)).toContainText("3 món trong ảnh")
    const inPhoto = main(page).locator("ul:not([role]) > li")
    await expect(inPhoto).toHaveCount(3)
    await expect(inPhoto.nth(1)).toContainText("Tạm hết")
    await expect(main(page)).toContainText("2 món còn hàng")
    await expect(main(page)).toContainText("Từ4.000.000\u00A0₫")
    await expect(main(page)).not.toContainText("Tủ Nháp")
    await expect(
      page.getByRole("link", { name: "Hỏi cả 3 món qua Zalo" })
    ).toHaveAttribute("href", "https://zalo.me/0900000222")
    await expect(
      page
        .getByRole("region", { name: "Thêm cho phòng khách" })
        .getByRole("listitem")
    ).toHaveCount(2)
    await expect(inPhoto.first().getByRole("link")).toHaveAttribute(
      "href",
      "/san-pham/sofa-vang"
    )
  })
})

test.describe("with a clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] })

  test("asking for the room copies each visible product without colour, and opens Zalo", async ({
    page,
    context,
  }) => {
    await context.route("https://zalo.me/**", (route) =>
      route.fulfill({ body: "Zalo" })
    )
    await page.goto(`${shop.origin}/theo-phong/phong-khach`, {
      waitUntil: "networkidle",
    })
    const opened = page.waitForEvent("popup")
    await page.getByRole("link", { name: "Hỏi cả 3 món qua Zalo" }).click()
    const tab = await opened
    expect(tab.url()).toBe("https://zalo.me/0900000222")
    await tab.close()

    const text = (
      await page.evaluate(() => navigator.clipboard.readText())
    ).replaceAll("\r\n", "\n")
    expect(text).toContain("Sofa Vàng\nMã: KL-")
    expect(text).toContain("Ghế Cánh\nMã: KL-")
    expect(text).toContain("Bàn Tròn\nMã: KL-")
    expect(text).toContain(`${shop.origin}/san-pham/sofa-vang`)
    expect(text).not.toContain("Tủ Nháp")
    expect(text).not.toContain("Màu:")
    await expect(
      main(page).getByRole("status").filter({ hasText: "Đã chép thông tin" })
    ).toBeVisible()
  })
})

test("adds all available room items to cart excluding sold-out ones", async ({
  page,
}) => {
  await page.goto(`${shop.origin}/theo-phong/phong-khach`, {
    waitUntil: "networkidle",
  })
  await page.getByRole("button", { name: "Thêm cả 2 món vào giỏ" }).click()
  await expect(
    page.getByRole("banner").getByRole("button", { name: "Giỏ hàng, 2 món" })
  ).toBeVisible()
})

test("a card in a room opens quick view from its photo", async ({ page }) => {
  await page.goto(`${shop.origin}/theo-phong/phong-khach`, {
    waitUntil: "networkidle",
  })
  await page
    .getByRole("region", { name: "Thêm cho phòng khách" })
    .getByRole("button", { name: "Xem nhanh Đèn Xanh", exact: true })
    .click()
  await expect(page.getByRole("dialog", { name: "Đèn Xanh" })).toBeVisible()
})

test("on a phone the total and the way to ask stay in sight along the list, and not after it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`${shop.origin}/theo-phong/phong-khach`)
  const ask = page.getByRole("link", { name: "Hỏi cả 3 món qua Zalo" })
  await expect(ask).toBeInViewport({ ratio: 1 })
  await expect(main(page).getByText("2 món còn hàng")).toBeInViewport()
  await page
    .getByRole("region", { name: "Thêm cho phòng khách" })
    .evaluate((more) => more.scrollIntoView({ block: "start" }))
  await expect(ask).not.toBeInViewport()
})

test("the address without a name shows the first room and points to its own address", async ({
  page,
}) => {
  await page.goto(`${shop.origin}/theo-phong`, { waitUntil: "networkidle" })
  await expect(heading(page)).toHaveText("Phòng khách")
  await expect(chosen(page)).toHaveText("Phòng khách")
  await expect(canonical(page)).toHaveAttribute(
    "href",
    `${shop.origin}/theo-phong/phong-khach`
  )
  await page.getByRole("link", { name: "Phòng ngủ" }).click()
  await expect(page).toHaveURL(`${shop.origin}/theo-phong/phong-ngu`)
  await expect(heading(page)).toHaveText("Phòng ngủ")
  await expect(chosen(page)).toHaveText("Phòng ngủ")
  await expect(
    page.getByRole("link", { name: "Hỏi món này qua Zalo" })
  ).toBeVisible()
  await expect(main(page)).not.toContainText("Thêm cho")
  await page.goBack()
  await expect(heading(page)).toHaveText("Phòng khách")
})

test("a room that is hidden or was never there is not found", async ({
  page,
  request,
}) => {
  for (const slug of ["phong-an", "khong-co", "%00"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    const response = await page.goto(`${shop.origin}/theo-phong/${slug}`)
    expect(response?.status(), slug).toBe(404)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(heading(page)).toHaveText("Không tìm thấy trang")
  }
  await page.goto(`${shop.origin}/theo-phong`)
  await expect(main(page)).not.toContainText("Phòng ăn")
  const sitemap = await (await request.get(`${shop.origin}/sitemap.xml`)).text()
  expect(sitemap).toContain("/theo-phong/phong-ngu<")
  expect(sitemap).not.toContain("phong-an")
})

test("a room whose goods are all sold out has no total", async ({ page }) => {
  await shop.sellOut("sofa-vang", "ban-tron")
  await page.goto(`${shop.origin}/theo-phong/phong-khach`)
  await expect(main(page).getByText("Tạm hết")).toHaveCount(3)
  await expect(main(page)).not.toContainText("còn hàng")
  await expect(main(page)).not.toContainText("Cả 3 món")
})

test("without the first room the next one is shown, without any the goods", async ({
  page,
}) => {
  const hide = (slug: string) =>
    shop.sql("update room set hidden_at = now() where slug = $1", slug)
  await hide("phong-khach")
  await page.goto(`${shop.origin}/theo-phong`)
  await expect(heading(page)).toHaveText("Phòng ngủ")

  await hide("phong-ngu")
  const response = await page.goto(`${shop.origin}/theo-phong`)
  expect(response?.status()).toBe(200)
  await expect(heading(page)).toHaveText("Chưa có phòng nào để xem")
  await expect(page.locator('head meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex"
  )
  await expect(canonical(page)).toHaveCount(0)
  await expect(
    main(page).getByRole("link", { name: "Xem tất cả sản phẩm" })
  ).toHaveAttribute("href", "/danh-muc")
})
