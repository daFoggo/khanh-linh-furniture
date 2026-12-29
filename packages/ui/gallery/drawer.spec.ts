import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { atRest, edges, putFinger, swipe } from "../../../tooling/swipe"
import { openAt } from "./measure"

const phone = { width: 390, height: 844 }

test.use({ hasTouch: true, viewport: phone })

const drawer = (page: Page) => page.locator("[data-slot=drawer-popup]")
const title = (page: Page) => drawer(page).getByRole("heading")

async function open(page: Page, name = "Mở ngăn kéo", width = phone.width) {
  await openAt(page, width, phone.height)
  await page.getByRole("button", { name, exact: true }).click()
  await expect(drawer(page)).toBeVisible()
  await atRest(page)
}

test.describe("with a finger", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium moves a finger"
  )

  test("a swipe takes the drawer away", async ({ page }) => {
    await open(page)
    await swipe(page, title(page), { x: 0, y: 260 })
    await expect(drawer(page)).toHaveCount(0)
  })

  test("a drawer that refuses to close follows the finger and goes back to its place", async ({
    page,
  }) => {
    await open(page)
    await page.getByRole("textbox", { name: "Tên món" }).fill("Ghế mới")
    const before = await edges(page, drawer(page))
    for (const by of [120, 260]) {
      // oxlint-disable-next-line no-await-in-loop -- one finger
      const finger = await putFinger(page, title(page))
      // oxlint-disable-next-line no-await-in-loop -- one finger
      for (const part of [0.1, 0.5, 1]) await finger.move(0, by * part)
      // oxlint-disable-next-line no-await-in-loop -- one finger
      await expect
        .poll(async () => (await drawer(page).boundingBox())?.y ?? 0)
        .toBeGreaterThan((before.top ?? 0) + 40)
      // oxlint-disable-next-line no-await-in-loop -- one finger
      await finger.lift()
      // oxlint-disable-next-line no-await-in-loop -- one finger
      await expect.poll(() => edges(page, drawer(page))).toEqual(before)
      // oxlint-disable-next-line no-await-in-loop -- one finger
      await expect(drawer(page)).not.toHaveAttribute("data-ending-style")
      // oxlint-disable-next-line no-await-in-loop -- one finger
      await expect(drawer(page)).toHaveCSS("opacity", "1")
    }
    await expect(page.getByRole("textbox", { name: "Tên món" })).toHaveValue(
      "Ghế mới"
    )
  })

  test("a drawer at the left goes away to the left only", async ({ page }) => {
    await open(page, "Mở ngăn bên trái")
    const before = await edges(page, drawer(page))
    await swipe(page, title(page), { x: 140, y: 0 })
    expect(await edges(page, drawer(page))).toEqual(before)
    await swipe(page, title(page), { x: -140, y: 0 })
    await expect(drawer(page)).toHaveCount(0)
  })
})

for (const { width, corners } of [
  { width: 320, corners: "24px 24px 0px 0px" },
  { width: 767, corners: "24px 24px 0px 0px" },
  { width: 768, corners: "32px 0px 0px 32px" },
  { width: 1280, corners: "32px 0px 0px 32px" },
]) {
  test(`a drawer is round only where it meets the page: ${width} px`, async ({
    page,
  }) => {
    await open(page, "Mở ngăn kéo", width)
    const { left, top, right, bottom } = await edges(page, drawer(page))
    expect([right, bottom]).toEqual([width, phone.height])
    if (width < 768) expect(left).toBe(0)
    else expect(top).toBe(0)
    await expect(drawer(page)).toHaveCSS("border-radius", corners)
    await expect(
      drawer(page).locator("[data-slot=drawer-swipe-handle]")
    ).toHaveCount(width < 768 ? 1 : 0)
  })
}
