import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { cutLabels, linesIn, openAt, openPage, shadowsOf } from "./measure"

const block = (page: Page) => page.locator("#lua-chon")
const radio = (page: Page, name: string) =>
  block(page).getByRole("radio", { name })
const slide = (page: Page, index: number) =>
  block(page).locator("[data-slot=product-gallery-slide]").nth(index)
const thumb = (page: Page, name: string) =>
  block(page).getByRole("button", { name })

const toTop = (target: Locator) =>
  target.evaluate((element) => element.scrollIntoView({ block: "start" }))

test("the arrow keys skip a locked choice, and a press on it changes nothing", async ({
  page,
}) => {
  await openPage(page)
  await radio(page, "1m8").focus()
  await page.keyboard.press("ArrowRight")
  await expect(radio(page, "2m4")).toBeChecked()
  await expect(radio(page, "2m2")).toBeDisabled()
  await block(page).getByText("2m2").click({ force: true })
  await expect(radio(page, "2m4")).toBeChecked()
})

test("the chosen one is filled with ink, and no line or shadow is drawn", async ({
  page,
}) => {
  await openPage(page)
  const fill = (name: string) =>
    block(page)
      .locator("label", { hasText: name })
      .evaluate((label) => getComputedStyle(label).backgroundColor)
  const [chosen, other] = [await fill("Caramel"), await fill("Kem")]
  expect(chosen).not.toBe(other)
  await block(page).getByText("Kem", { exact: true }).click()
  await page.mouse.move(0, 0)
  await expect.poll(() => fill("Kem")).toBe(chosen)
  await expect.poll(() => fill("Caramel")).toBe(other)
  expect(await linesIn(page, "#lua-chon")).toEqual([])
  expect(await shadowsOf(page, "#lua-chon")).toEqual([])
})

test("a small photo shows its photo, a swipe marks its small one, and other photos start again", async ({
  page,
}) => {
  await openPage(page)
  await thumb(page, "Ảnh 2").click()
  await expect(slide(page, 1)).toBeInViewport({ ratio: 0.4 })
  await expect(thumb(page, "Ảnh 2")).toHaveAttribute("aria-pressed", "true")
  await block(page)
    .locator("[data-slot=product-gallery-stage]")
    .evaluate((stage) => {
      stage.scrollTo({ left: stage.clientWidth * 2, behavior: "instant" })
    })
  await expect(thumb(page, "Ảnh 3")).toHaveAttribute("aria-pressed", "true")
  await block(page).getByText("Kem", { exact: true }).click()
  await expect(thumb(page, "Ảnh 1")).toHaveAttribute("aria-pressed", "true")
})

test("the bar comes once the button it repeats has gone by, and leaves at the end", async ({
  page,
}) => {
  await openAt(page, 900, 600)
  const dock = block(page).locator("[data-slot=dock]")
  const ask = block(page).getByRole("button", { name: "Hỏi qua Zalo" }).first()

  await toTop(block(page))
  await expect(dock).toHaveAttribute("inert")
  await expect(dock).toHaveCSS("opacity", "0")
  await ask.evaluate((button) => {
    scrollBy(0, button.getBoundingClientRect().bottom + 8)
  })
  await expect(dock).not.toHaveAttribute("inert")
  await expect(dock).toHaveCSS("opacity", "1")
  await expect(dock).toBeInViewport({ ratio: 1 })
  await page.evaluate(() => scrollTo(0, 0))
  await expect(dock).toHaveAttribute("inert")
  await toTop(page.locator("#lua-chon + *"))
  await expect(dock).toHaveAttribute("inert")
})

for (const width of [320, 1440]) {
  test(`nothing is cut at ${width} px`, async ({ page }) => {
    await openAt(page, width, 800)
    expect(await cutLabels(page, "#lua-chon")).toEqual([])
  })
}
