import { expect, test } from "@playwright/test"

import { missingPairs, requireMatches } from "./helpers/elements"
import { holdRequests } from "./helpers/hold-requests"
import { accountMenu, signIn } from "./helpers/sign-in"

test("every control shows its focus in forced colors", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" })
  await page.goto("/login?redirect=/dashboard/password")
  const outline = () =>
    page.evaluate(() => {
      const element = document.activeElement ?? document.body
      return `${element.tagName} ${getComputedStyle(element).outlineStyle}`
    })
  await page.getByLabel("Email").focus()
  expect(await outline()).toBe("INPUT solid")
  await page.getByRole("button", { name: "Sign in" }).focus()
  expect(await outline()).toBe("BUTTON solid")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  for (const name of ["Overview", "Password"]) {
    // oxlint-disable-next-line no-await-in-loop -- one element has the focus at a time
    await page.getByRole("link", { name, exact: true }).focus()
    // oxlint-disable-next-line no-await-in-loop -- one element has the focus at a time
    expect(await outline()).toBe("A solid")
  }
  await accountMenu(page).focus()
  await expect(page.getByRole("link", { name: "Password" })).toHaveCSS(
    "outline-style",
    "none"
  )
})

test("a pressed button keeps the focus while it works and after a failure", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/password")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  const release = await holdRequests(page, /_serverFn/, undefined, "abort")
  await page.getByLabel("Current password").fill("password")
  await page.getByLabel("New password").fill("long enough for it")
  const save = page.getByRole("button", { name: "Change password" })
  await save.focus()
  await page.keyboard.press("Enter")
  await expect(save).toBeDisabled()
  await expect(save).toBeFocused()
  release()
  await expect(page.getByRole("alert")).toBeVisible()
  await expect(save).toBeFocused()
})

test("the menu button says whether the menu is open", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "lan")
  await expect(accountMenu(page)).toBeEnabled()
  const button = page.getByRole("button", { name: "Show or hide the menu" })
  await expect(button).toHaveAttribute("aria-expanded", "true")
  await button.click()
  await expect(button).toHaveAttribute("aria-expanded", "false")
})

test("the dialog fits a short window and scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 256 })
  await page.goto("/login?redirect=/dashboard/accounts")
  await signIn(page, "chu")
  await page.waitForURL("/dashboard/accounts")
  await page.getByRole("button", { name: "Add account" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Name").fill("Never saved")
  await dialog.getByLabel("Email").fill("never@example.test")
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("long enough for it")
  await page.route(/_serverFn/, (route) => route.abort())
  await dialog.getByRole("button", { name: "Add account" }).click()
  await expect(dialog.getByRole("alert")).toBeVisible()
  const box = await dialog.boundingBox()
  expect(box?.y).toBeGreaterThanOrEqual(0)
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(256)
  await dialog.getByRole("button", { name: "Cancel" }).click()
  await expect(dialog).toBeHidden()
})

for (const colorScheme of ["light", "dark"] as const) {
  test(`forced colors in ${colorScheme}: what is chosen stays readable, and panels have an edge`, async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active", colorScheme })
    await page.goto("/login?redirect=/dashboard/password")
    await signIn(page, "lan")
    await expect(accountMenu(page)).toBeEnabled()
    for (const chosen of [
      page.getByRole("link", { name: "Password", exact: true }),
      page.getByRole("link", { name: "English" }),
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one control after the other
      const colors = await chosen.evaluate((element) => {
        const style = getComputedStyle(element)
        const probe = document.createElement("div")
        probe.style.cssText =
          "forced-color-adjust: none; background: SelectedItem; color: SelectedItemText"
        document.body.append(probe)
        const { backgroundColor, color } = getComputedStyle(probe)
        const icon = getComputedStyle(element.querySelector("svg") ?? element)
        const result = {
          isAdjusted: style.forcedColorAdjust,
          fill: style.backgroundColor === backgroundColor,
          text: style.color === color,
          icon: icon.color === color,
        }
        probe.remove()
        return result
      })
      expect(colors).toEqual({
        isAdjusted: "none",
        fill: true,
        text: true,
        icon: true,
      })
    }
    const edgeOf = (slot: string) =>
      expect(page.locator(`[data-slot=${slot}]`).first())
    await accountMenu(page).click()
    await edgeOf("dropdown-menu-content").toHaveCSS("outline-style", "solid")
    await page.keyboard.press("Escape")
    await page.goto("/dashboard/faqs")
    await page.getByRole("button", { name: "Add question" }).click()
    await edgeOf("dialog-content").toHaveCSS("outline-style", "solid")
    await edgeOf("dialog-close").toHaveCSS("border-top-width", "1px")
    await edgeOf("dialog-close").not.toHaveCSS(
      "border-top-color",
      "rgba(0, 0, 0, 0)"
    )
  })
}

test("one Escape closes the menu on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "lan")
  const button = page.getByRole("button", { name: "Show or hide the menu" })
  await expect(button).toHaveCount(1)
  await expect(button).toBeEnabled()
  await button.click()
  const sheet = page.getByRole("dialog", { name: "Main menu" })
  await expect(sheet).toBeVisible()
  expect((await sheet.boundingBox())?.width).toBeCloseTo(288)
  await sheet.getByRole("link", { name: "Overview" }).focus()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
})

const nested = [
  [
    "[data-slot=dialog-content]",
    "[data-slot=input], [data-slot=input-group], [data-slot=alert]",
  ],
  ["[data-slot=dropdown-menu-content]", "[role=menuitem]"],
  ["[data-slot=input-group]", "[data-slot=input-group-addon] > *"],
] as const

test("a corner runs parallel to the corner around it", async ({ page }) => {
  const matched = new Set<string>()
  const uneven = async () => {
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .getAnimations()
            .some((animation) => animation instanceof CSSTransition)
        )
      )
      .toBe(false)
    const { found, problems } = await page.evaluate((pairs) => {
      const seen: string[] = []
      const bad: string[] = []
      for (const [outside, inside] of pairs) {
        for (const outer of document.querySelectorAll(outside)) {
          const around = parseFloat(getComputedStyle(outer).borderRadius)
          const box = outer.getBoundingClientRect()
          for (const inner of outer.querySelectorAll(inside)) {
            seen.push(`${outside} -> ${inside}`)
            const radius = parseFloat(getComputedStyle(inner).borderRadius)
            const { left, right, top, bottom } = inner.getBoundingClientRect()
            const gap = Math.min(
              left - box.left,
              box.right - right,
              top - box.top,
              box.bottom - bottom
            )
            if (gap < around && Math.abs(radius - (around - gap)) > 1) {
              bad.push(`${inside}: ${radius} in ${around}, ${gap} apart`)
            }
          }
        }
      }
      return { found: seen, problems: bad }
    }, nested)
    requireMatches(found, "nested corner pairs")
    for (const pair of found) matched.add(pair)
    return problems
  }
  await page.goto("/login?redirect=/dashboard/accounts")
  await expect(page.getByLabel("Email")).toBeEnabled()
  expect.soft(await uneven()).toEqual([])
  await signIn(page, "chu")
  await expect(accountMenu(page)).toBeEnabled()
  await accountMenu(page).click()
  await expect(page.getByRole("menu")).toBeVisible()
  expect.soft(await uneven()).toEqual([])
  await page.goto("/dashboard/accounts")
  await page.getByRole("button", { name: "Add account" }).click()
  await expect(page.getByRole("dialog")).toBeVisible()
  expect.soft(await uneven()).toEqual([])
  await page.goto("/dashboard/password")
  await expect(page.getByLabel("New password")).toBeVisible()
  expect(await uneven()).toEqual([])
  expect(missingPairs(nested, matched)).toEqual([])
})

test("with reduced motion the menu of a phone does not move", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/login?redirect=/dashboard/")
  await signIn(page, "lan")
  const button = page.getByRole("button", { name: "Show or hide the menu" })
  await expect(button).toHaveCount(1)
  await expect(button).toBeEnabled()
  await page.evaluate(() => {
    const places = new Set<number>()
    const watch = () => {
      const menu = document.querySelector("[role=dialog]")
      if (menu) places.add(Math.round(menu.getBoundingClientRect().left))
      document.body.dataset.places = [...places].join()
      requestAnimationFrame(watch)
    }
    watch()
  })
  await button.click()
  const sheet = page.getByRole("dialog", { name: "Main menu" })
  await expect(sheet).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(sheet).toBeHidden()
  await expect(page.locator("body")).toHaveAttribute("data-places", "0")
})
