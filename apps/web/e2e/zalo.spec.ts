import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { originOf } from "./helpers/ports"
import { recordProblems } from "./helpers/problems"
import { onSale, sofa } from "./helpers/products"
import { seller } from "./helpers/shop"

const zalo = `https://zalo.me/${seller.zalo}`
const copied = "Đã chép thông tin món. Dán vào khung chat Zalo nhé."
const address = (path: string) => `${originOf("web")}/san-pham/${path}`

test.beforeEach(async ({ context }) => {
  await context.route("https://zalo.me/**", (route) =>
    route.fulfill({ body: "Zalo" })
  )
})

const askIn = (area: Locator) =>
  area.getByRole("link", { name: "Hỏi qua Zalo" })
const mainAsk = (page: Page) => askIn(page.getByRole("main")).first()
const bar = (page: Page) => page.getByRole("region", { name: /^Hỏi nhanh về/ })
const card = (page: Page, name: string) =>
  page.getByRole("button", { name: `Xem nhanh ${name}`, exact: true })
const choose = (area: Locator, name: string) =>
  area.locator("label").filter({ hasText: name }).click()

async function press(page: Page, ask: Locator) {
  const opened = page.waitForEvent("popup")
  await ask.click()
  const tab = await opened
  expect(tab.url()).toBe(zalo)
  await tab.close()
}
const clipboard = async (page: Page) =>
  (await page.evaluate(() => navigator.clipboard.readText())).replaceAll(
    "\r\n",
    "\n"
  )

test.describe("with a clipboard", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] })

  test("the button of the page copies the chosen colour and size, and says so until they change", async ({
    page,
  }) => {
    await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
    const main = page.getByRole("main")
    await choose(main, "Đen")
    await expect(page).toHaveURL(/mau=/)
    await press(page, mainAsk(page))
    const [name, code, ...rest] = (await clipboard(page)).split("\n")
    expect(name).toBe("Sofa Nhiều Cỡ")
    expect(code).toMatch(/^Mã: KL-\d{4}$/)
    expect(rest).toEqual([
      "Màu: Đen",
      "Cỡ: 1m8",
      "Giá: 10.500.000\u00A0₫",
      page.url(),
    ])
    const said = main.getByRole("status").filter({ hasText: copied })
    await expect(said).toBeVisible()
    await choose(main, "Vàng")
    await expect(said).toHaveCount(0)
  })

  test("a product with nothing to choose copies no colour and no size", async ({
    page,
  }) => {
    await page.goto(`/san-pham/${onSale}`, { waitUntil: "networkidle" })
    await press(page, mainAsk(page))
    expect((await clipboard(page)).split("\n").slice(2)).toEqual([
      "Giá: 4.000.000\u00A0₫",
      address(onSale),
    ])
  })

  test("the bar comes when the button is out of sight, and asks about the same choice", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
    await choose(page.getByRole("main"), "Xanh")
    await mainAsk(page).scrollIntoViewIfNeeded()
    await expect(bar(page)).toHaveAttribute("inert")
    await page
      .getByRole("heading", { name: "Bàn khác" })
      .scrollIntoViewIfNeeded()
    await expect(bar(page)).toContainText("Xanh, 2m2")
    await expect(bar(page)).toContainText("13.000.000 ₫")
    await press(page, askIn(bar(page)))
    expect(await clipboard(page)).toContain("Màu: Xanh\nCỡ: 2m2\nGiá: 13.000")
    await expect(bar(page).getByRole("status")).toHaveText(copied)
  })

  for (const width of [390, 1440]) {
    test(`quick view chooses, asks, and leads to the same choice at ${width} px`, async ({
      page,
    }) => {
      const problems = recordProblems(page)
      await page.setViewportSize({ width, height: 844 })
      await page.goto("/san-pham/ban-tron", { waitUntil: "networkidle" })
      await card(page, "Sofa Nhiều Cỡ").click()
      const view = page.getByRole("dialog", { name: "Sofa Nhiều Cỡ" })
      await expect(view.getByRole("radio", { name: "Vàng" })).toBeChecked()
      await choose(view, "Đen")
      await expect(view.locator("[data-slot=price]")).toHaveText("10.500.000 ₫")
      await expect(view.locator("img").first()).toHaveAttribute("alt", "Đen")
      await expect(page).toHaveURL("/san-pham/ban-tron")

      await press(page, askIn(view))
      expect(await clipboard(page)).toContain("Màu: Đen\nCỡ: 1m8")
      await expect(
        view.getByRole("status").filter({ hasText: copied })
      ).toBeVisible()

      await page.keyboard.press("Escape")
      await expect(view).toHaveCount(0)
      await expect(card(page, "Sofa Nhiều Cỡ")).toBeFocused()

      await card(page, "Sofa Nhiều Cỡ").click()
      await expect(view.getByRole("radio", { name: "Vàng" })).toBeChecked()
      await choose(view, "Xanh")
      await view.getByRole("link", { name: "Xem chi tiết" }).click()
      await expect(page).toHaveURL(
        new RegExp(`/san-pham/${sofa}\\?mau=\\d+&co=\\d+$`)
      )
      await expect(view).toHaveCount(0)
      await expect(
        page.getByRole("main").getByRole("radio", { name: "Xanh" })
      ).toBeChecked()
      expect(problems).toEqual([])
    })
  }
})

test("a blocked clipboard still opens Zalo, and the page names the code", async ({
  page,
}) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"))
  })
  await page.goto(`/san-pham/${sofa}`, { waitUntil: "networkidle" })
  await press(page, mainAsk(page))
  await expect(
    page.getByRole("status").filter({ hasText: "Chưa chép được" })
  ).toHaveText(/Gửi shop mã KL-\d{4} nhé\.$/)
})

test("quick view shows the card at once, and says when the rest does not come", async ({
  page,
}) => {
  await page.goto("/san-pham/ban-tron", { waitUntil: "networkidle" })
  const fail = await holdRequests(page, "**/_serverFn/**", undefined, "abort")
  await card(page, "Sofa Nhiều Cỡ").click()
  const view = page.getByRole("dialog", { name: "Sofa Nhiều Cỡ" })
  await expect(view.locator("[data-slot=price]")).toContainText("4.000.000 ₫")
  await expect(view.locator("img").first()).toBeVisible()
  fail()
  await expect(view.getByRole("alert")).toContainText("Chưa tải được", {
    timeout: 20_000,
  })
  await expect(
    view.getByRole("link", { name: "Xem chi tiết" })
  ).toHaveAttribute("href", new RegExp(`/san-pham/${sofa}`))
})

test("quick view that cannot load opens the page instead", async ({ page }) => {
  await page.goto("/san-pham/ban-tron", { waitUntil: "networkidle" })
  await page.route("**/quick-view-panel*.js", (route) => route.abort())
  await card(page, "Sofa Nhiều Cỡ").click()
  await expect(page).toHaveURL(new RegExp(`/san-pham/${sofa}\\?mau=\\d+$`))
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the button still leads to Zalo, and nothing covers the page", async ({
    page,
  }) => {
    await page.goto(`/san-pham/${sofa}`)
    await press(page, mainAsk(page))
    await expect(bar(page)).toHaveAttribute("inert")
  })
})
