import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { openShop } from "./helpers/own-shop"
import type { OwnShop } from "./helpers/own-shop"
import { seller } from "./helpers/shop"

const aboutVisits =
  "Web đếm số lượt xem ẩn danh để biết món nào được quan tâm. Web không dùng cookie để theo dõi bạn và không lưu địa chỉ mạng của bạn."

test.describe.configure({ mode: "default" })

let shop: OwnShop

const setSeller = (contact: { phone: string; email: string; zalo: string }) =>
  shop.sql(
    "update setting set value = $1 where key = 'seller'",
    JSON.stringify({ ...seller, ...contact })
  )
const setLegal = (legal: { privacy: string; complaints: string }) =>
  shop.sql(
    "update setting set value = $1 where key = 'legal'",
    JSON.stringify(legal)
  )
const hideBed = (isHidden: boolean) =>
  shop.sql(
    "update product set hidden_at = case when $1 then now() end where slug = 'giuong-go'",
    isHidden
  )

test.beforeAll(async () => {
  shop = await openShop("sellerShop")
  await shop.sql(
    `insert into room (slug, name, position, hidden_at, photo_id, alt, focus_x, focus_y)
     select 'phong-doc-sach', 'Phòng đọc sách', 1, null, photo_id, alt, focus_x, focus_y
     from room where slug = 'phong-khach'`
  )
  await shop.fillRoom(
    "phong-doc-sach",
    ["ghe-den", "sofa-hai-mau", "giuong-go", "mon-da-an"],
    []
  )
  await setSeller({
    phone: "0912345678",
    email: "lienhe@khanhlinh.example",
    zalo: "0987654321",
  })
  await setLegal({
    privacy: "Chúng tôi chỉ dùng số điện thoại để giao hàng và bảo hành.",
    complaints: "Gửi ảnh lỗi qua Zalo trong 7 ngày để được đổi mới.",
  })
})
test.afterAll(() => shop.close())

const main = (page: Page) => page.getByRole("main")
const part = (page: Page, id: string) => main(page).locator(`section#${id}`)

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("room page shows each visible item name and price without JavaScript", async ({
    page,
  }) => {
    await page.goto(`${shop.origin}/theo-phong/phong-doc-sach`)
    const inPhoto = main(page).locator("ul:not([role]) > li")
    await expect(inPhoto).toHaveCount(3)

    await expect(inPhoto.nth(0)).toContainText("Ghế Đen")
    await expect(inPhoto.nth(0).locator("[data-slot=price]")).toHaveText(
      "2.000.000 ₫"
    )
    await expect(inPhoto.nth(1)).toContainText("Sofa Hai Màu")
    await expect(inPhoto.nth(1).locator("[data-slot=price]")).toHaveText(
      "Từ4.000.000 ₫"
    )
    await expect(inPhoto.nth(2)).toContainText("Giường Gỗ")
    await expect(inPhoto.nth(2).locator("[data-slot=price]")).toHaveText(
      "2.000.000 ₫"
    )
    await expect(main(page)).not.toContainText("Món Đã Ẩn")
  })
})

test.describe("with a clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] })

  test("every copied room line has price and address, and a hidden product leaves the message and lowers the count", async ({
    page,
    context,
  }) => {
    await context.route("https://zalo.me/**", (route) =>
      route.fulfill({ body: "Zalo" })
    )
    await page.goto(`${shop.origin}/theo-phong/phong-doc-sach`, {
      waitUntil: "networkidle",
    })
    await expect(main(page)).toContainText("3 món trong ảnh")
    const askThree = page.getByRole("link", {
      name: "Hỏi cả 3 món qua Zalo",
    })
    const openedThree = page.waitForEvent("popup")
    await askThree.click()
    const tabThree = await openedThree
    expect(tabThree.url()).toBe("https://zalo.me/0987654321")
    await tabThree.close()

    const firstText = (
      await page.evaluate(() => navigator.clipboard.readText())
    ).replaceAll("\r\n", "\n")
    expect(firstText).not.toContain("Màu:")
    expect(firstText).not.toContain("Món Đã Ẩn")
    const firstBlocks = firstText.split("\n\n")
    expect(firstBlocks).toHaveLength(3)
    expect(firstBlocks[0]?.split("\n")).toEqual([
      "Ghế Đen",
      expect.stringMatching(/^Mã: KL-\d{4}$/),
      "Giá: 2.000.000\u00A0₫",
      `${shop.origin}/san-pham/ghe-den`,
    ])
    expect(firstBlocks[1]?.split("\n")).toEqual([
      "Sofa Hai Màu",
      expect.stringMatching(/^Mã: KL-\d{4}$/),
      "Giá: Từ 4.000.000\u00A0₫",
      `${shop.origin}/san-pham/sofa-hai-mau`,
    ])
    expect(firstBlocks[2]?.split("\n")).toEqual([
      "Giường Gỗ",
      expect.stringMatching(/^Mã: KL-\d{4}$/),
      "Giá: 2.000.000\u00A0₫",
      `${shop.origin}/san-pham/giuong-go`,
    ])

    try {
      await hideBed(true)
      await page.reload({ waitUntil: "networkidle" })
      await expect(main(page)).toContainText("2 món trong ảnh")
      const askTwo = page.getByRole("link", {
        name: "Hỏi cả 2 món qua Zalo",
      })
      const openedTwo = page.waitForEvent("popup")
      await askTwo.click()
      const tabTwo = await openedTwo
      expect(tabTwo.url()).toBe("https://zalo.me/0987654321")
      await tabTwo.close()

      const secondText = (
        await page.evaluate(() => navigator.clipboard.readText())
      ).replaceAll("\r\n", "\n")
      expect(secondText).not.toContain("Giường Gỗ")
      expect(secondText).not.toContain("Món Đã Ẩn")
      expect(secondText).not.toContain("Màu:")
      const secondBlocks = secondText.split("\n\n")
      expect(secondBlocks).toHaveLength(2)
      expect(secondBlocks[0]?.split("\n")).toEqual([
        "Ghế Đen",
        expect.stringMatching(/^Mã: KL-\d{4}$/),
        "Giá: 2.000.000\u00A0₫",
        `${shop.origin}/san-pham/ghe-den`,
      ])
      expect(secondBlocks[1]?.split("\n")).toEqual([
        "Sofa Hai Màu",
        expect.stringMatching(/^Mã: KL-\d{4}$/),
        "Giá: Từ 4.000.000\u00A0₫",
        `${shop.origin}/san-pham/sofa-hai-mau`,
      ])
    } finally {
      await hideBed(false)
    }
  })
})

test("/ho-tro shows phone, email, Zalo, privacy and complaints from settings", async ({
  page,
}) => {
  await page.goto(`${shop.origin}/ho-tro`)
  const about = part(page, "nguoi-ban")
  await expect(
    about.getByRole("link", { name: "0912 345 678" })
  ).toHaveAttribute("href", "tel:0912345678")
  await expect(
    about.locator('a[href="mailto:lienhe@khanhlinh.example"]')
  ).toHaveText("lienhe@khanhlinh.example")
  await expect(
    main(page).getByRole("link", { name: "Nhắn Zalo" })
  ).toHaveAttribute("href", "https://zalo.me/0987654321")
  await expect(
    part(page, "quyen-rieng-tu").locator("[data-slot=plain-text]")
  ).toHaveText([
    "Chúng tôi chỉ dùng số điện thoại để giao hàng và bảo hành.",
    aboutVisits,
  ])
  await expect(
    part(page, "khieu-nai").locator("[data-slot=plain-text]")
  ).toHaveText("Gửi ảnh lỗi qua Zalo trong 7 ngày để được đổi mới.")

  await setSeller({
    phone: "0933445566",
    email: "hotro@khanhlinh.example",
    zalo: "0944556677",
  })
  await setLegal({
    privacy: "Dữ liệu khách hàng không chia sẻ cho bên thứ ba.",
    complaints: "Hoàn tiền trong 3 ngày làm việc nếu hàng hỏng.",
  })

  await page.reload()
  await expect(
    about.getByRole("link", { name: "0933 445 566" })
  ).toHaveAttribute("href", "tel:0933445566")
  await expect(
    about.locator('a[href="mailto:hotro@khanhlinh.example"]')
  ).toHaveText("hotro@khanhlinh.example")
  await expect(
    main(page).getByRole("link", { name: "Nhắn Zalo" })
  ).toHaveAttribute("href", "https://zalo.me/0944556677")
  await expect(
    part(page, "quyen-rieng-tu").locator("[data-slot=plain-text]")
  ).toHaveText([
    "Dữ liệu khách hàng không chia sẻ cho bên thứ ba.",
    aboutVisits,
  ])
  await expect(
    part(page, "khieu-nai").locator("[data-slot=plain-text]")
  ).toHaveText("Hoàn tiền trong 3 ngày làm việc nếu hàng hỏng.")
})
