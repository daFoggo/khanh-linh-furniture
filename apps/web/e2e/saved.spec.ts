import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import { comesAndGoes, setHidden } from "./helpers/shop"

const heart = (page: Page, name: string) =>
  page
    .getByRole("main")
    .getByRole("button", { name: `Lưu món ${name}`, exact: true })
const inHeader = (page: Page, name: string) =>
  page.getByRole("banner").getByRole("link", { name, exact: true })
const names = (page: Page) =>
  page.getByRole("main").getByRole("heading", { level: 3 })

test("a saved product keeps its colour, stays after a reload and shows in the other tab", async ({
  page,
  context,
}) => {
  const problems = recordProblems(page)
  const other = await context.newPage()
  await other.goto("/da-luu", { waitUntil: "networkidle" })
  await expect(other.getByRole("main")).toContainText("Chưa lưu món nào")

  await page.goto("/danh-muc/sofa?mau=den", { waitUntil: "networkidle" })
  await heart(page, "Sofa Hai Màu").click()
  await expect(heart(page, "Sofa Hai Màu")).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await expect(inHeader(page, "Đã lưu, 1 món")).toBeVisible()
  await expect(inHeader(other, "Đã lưu, 1 món")).toBeVisible()
  await expect(names(other)).toHaveText(["Sofa Hai Màu"])

  await page.reload()
  await inHeader(page, "Đã lưu, 1 món").click()
  await expect(names(page)).toHaveText(["Sofa Hai Màu"])
  const card = page.getByRole("main").getByRole("listitem")
  await expect(card).toContainText(
    "Rộng 160 × sâu 80 × cao 75 cm, còn 1 cỡ khác"
  )
  await expect(
    card.getByRole("img", { name: "Sofa Hai Màu Đen" })
  ).toBeVisible()
  expect(problems).toEqual([])
})

test("one that is taken off can come back to its place", async ({ page }) => {
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  for (const name of ["Sofa Vàng", "Sofa Hai Màu", "Sofa Biển"]) {
    // oxlint-disable-next-line no-await-in-loop -- the order of the clicks is the order of the list
    await heart(page, name).click()
  }
  await inHeader(page, "Đã lưu, 3 món").click()
  const all = ["Sofa Biển", "Sofa Hai Màu", "Sofa Vàng"]
  await expect(names(page)).toHaveText(all)
  await heart(page, "Sofa Hai Màu").click()
  await expect(names(page)).toHaveText(["Sofa Biển", "Sofa Vàng"])
  await expect(page.getByRole("main")).toBeFocused()
  await page.getByRole("button", { name: "Hoàn tác" }).click()
  await expect(names(page)).toHaveText(all)
  await expect(inHeader(page, "Đã lưu, 3 món")).toBeVisible()
})

test("a hidden product leaves the page and the count, and returns with the shop", async ({
  page,
}) => {
  const { slug, name } = comesAndGoes
  await page.goto("/tim-kiem?q=kệ ẩn", { waitUntil: "networkidle" })
  await heart(page, name).click()
  await expect(inHeader(page, "Đã lưu, 1 món")).toBeVisible()
  await setHidden(slug, true)
  try {
    await page.goto("/da-luu")
    await expect(page.getByRole("main")).toContainText(
      "Món bạn lưu hiện không bán"
    )
    await expect(inHeader(page, "Đã lưu")).toBeVisible()
  } finally {
    await setHidden(slug, false)
  }
  await page.reload()
  await expect(names(page)).toHaveText([name])
  await expect(inHeader(page, "Đã lưu, 1 món")).toBeVisible()
})

test("a browser that blocks storage keeps the list while the page is open", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get: () => {
        throw new DOMException("blocked", "SecurityError")
      },
    })
  })
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await heart(page, "Sofa Biển").click()
  await inHeader(page, "Đã lưu, 1 món").click()
  await expect(names(page)).toHaveText(["Sofa Biển"])
})

test("a list that cannot be read says so and can be tried again", async ({
  page,
}) => {
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await heart(page, "Sofa Biển").click()
  await page.route(/_serverFn/, (route) => route.abort())
  await inHeader(page, "Đã lưu, 1 món").click()
  const again = page.getByRole("main").getByRole("button", { name: "Thử lại" })
  await expect(again).toBeVisible({ timeout: 15_000 })
  await page.unroute(/_serverFn/)
  await again.click()
  await expect(names(page)).toHaveText(["Sofa Biển"])
})

test("removing a product while a newly visible one loads shows loading instead of hidden", async ({
  page,
}) => {
  const { slug, name } = comesAndGoes
  await page.goto("/tim-kiem?q=kệ ẩn", { waitUntil: "networkidle" })
  await heart(page, name).click()
  await page.goto("/danh-muc/sofa", { waitUntil: "networkidle" })
  await heart(page, "Sofa Biển").click()
  await setHidden(slug, true)
  try {
    await inHeader(page, "Đã lưu, 2 món").click()
    await expect(names(page)).toHaveText(["Sofa Biển"])
    await setHidden(slug, false)
    let release: (() => void) | undefined
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(/_serverFn/, async (route) => {
      await held
      await route.continue()
    })
    await heart(page, "Sofa Biển").click()
    await expect(page.getByRole("main")).not.toContainText(
      "Món bạn lưu hiện không bán"
    )
    release?.()
    await expect(names(page)).toHaveText([name])
    await page.unroute(/_serverFn/)
  } finally {
    await setHidden(slug, false)
  }
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the page says why it stays empty", async ({ page }) => {
    await page.goto("/da-luu")
    expect(await page.locator("noscript").innerText()).toContain(
      "cần JavaScript để hiện"
    )
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex"
    )
  })
})
