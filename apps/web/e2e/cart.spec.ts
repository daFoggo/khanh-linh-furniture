import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { sofa } from "./helpers/products"
import { seller } from "./helpers/shop"

const zalo = `https://zalo.me/${seller.zalo}`
const cartButton = (page: Page, name: string | RegExp = /^Giỏ hàng/) =>
  page.getByRole("banner").getByRole("button", { name })
const cartDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Giỏ hàng" })

test.beforeEach(async ({ context }) => {
  await context.route("https://zalo.me/**", (route) =>
    route.fulfill({ body: "Zalo" })
  )
})

test.describe("with a clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] })

  test("adds from product page, persists on reload, updates qty, removes with undo, and sends to Zalo", async ({
    page,
  }) => {
    await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
    await page.getByRole("button", { name: "Thêm vào giỏ" }).click()
    await expect(cartButton(page, "Giỏ hàng, 1 món")).toBeVisible()

    await page.reload({ waitUntil: "networkidle" })
    await cartButton(page, "Giỏ hàng, 1 món").click()
    const drawer = cartDialog(page)
    await expect(drawer).toBeVisible()
    await expect(drawer).toContainText("Sofa Nhiều Cỡ")

    await drawer
      .getByRole("button", { name: /Tăng số lượng Sofa Nhiều Cỡ/ })
      .click()
    await expect(
      drawer.getByRole("status", { name: "Số lượng: 2" })
    ).toBeVisible()

    const opened = page.waitForEvent("popup")
    await drawer.getByRole("link", { name: "Gửi giỏ hàng qua Zalo" }).click()
    const tab = await opened
    expect(tab.url()).toBe(zalo)
    await tab.close()

    const copied = (
      await page.evaluate(() => navigator.clipboard.readText())
    ).replaceAll("\r\n", "\n")
    expect(copied).toContain("Sofa Nhiều Cỡ (x2)")
    expect(copied).toContain("Mã: KL-")
    expect(copied).toContain("Tổng cộng 2 món:")

    await drawer.getByRole("button", { name: /Xóa Sofa Nhiều Cỡ/ }).click()
    await expect(drawer).toContainText("Giỏ hàng đang trống")
    await page.getByRole("button", { name: "Hoàn tác" }).click()
    await expect(drawer).toContainText("Sofa Nhiều Cỡ")
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
    await expect(cartButton(page, "Giỏ hàng, 2 món")).toBeVisible()
  })
})

test("adds from a product card plus button and opens the cart drawer", async ({
  page,
}) => {
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await page
    .getByRole("main")
    .getByRole("button", { name: "Thêm Sofa Vàng vào giỏ" })
    .click()
  await expect(cartButton(page, "Giỏ hàng, 1 món")).toBeVisible()
  await page.getByRole("button", { name: "Xem giỏ" }).click()
  await expect(cartDialog(page)).toContainText("Sofa Vàng")
})

test("blocked clipboard in cart drawer still opens Zalo and shows product code", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"))
  })
  await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
  await page.getByRole("button", { name: "Thêm vào giỏ" }).click()
  await cartButton(page, "Giỏ hàng, 1 món").click()
  const drawer = cartDialog(page)
  const opened = page.waitForEvent("popup")
  await drawer.getByRole("link", { name: "Gửi giỏ hàng qua Zalo" }).click()
  const tab = await opened
  expect(tab.url()).toBe(zalo)
  await tab.close()
  await expect(
    drawer.getByRole("status").filter({ hasText: "Chưa chép được giỏ hàng" })
  ).toHaveText(/Gửi shop mã KL-\d{4} nhé\.$/)
})

test("under reduced motion, the add-to-cart button resets from added state automatically", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
  const addButton = page.getByRole("button", { name: "Thêm vào giỏ" })
  await addButton.click()
  const addedLabel = addButton.locator("span").nth(1)
  await expect(addedLabel).toHaveCSS("opacity", "1")
  await expect(addedLabel).toHaveCSS("opacity", "0")
})

test("does not flash unavailable state while refetching cart products", async ({
  page,
}) => {
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await page
    .getByRole("main")
    .getByRole("button", { name: "Thêm Sofa Vàng vào giỏ" })
    .click()
  await cartButton(page, "Giỏ hàng, 1 món").click()
  await expect(cartDialog(page)).toContainText("Sofa Vàng")
  await page.keyboard.press("Escape")
  await expect(cartDialog(page)).toBeHidden()

  const release = await holdRequests(page, /_serverFn/)
  await page
    .getByRole("main")
    .getByRole("button", { name: "Thêm Sofa Hai Màu vào giỏ" })
    .click()
  await cartButton(page, "Giỏ hàng, 2 món").click()
  await expect(cartDialog(page)).not.toContainText("Món này hiện không còn bán")
  release()
  await expect(cartDialog(page)).toContainText("Sofa Hai Màu")
})
