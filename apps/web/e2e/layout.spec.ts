import { expect, test } from "@playwright/test"

import { findTooWide, setLargeText } from "../../../tooling/large-text"
import { checkElements, requireElements } from "./helpers/elements"
import { accountMenu, openAs, signIn, vietnamese } from "./helpers/sign-in"

const languages = [
  { prefix: "", labels: undefined },
  { prefix: "/vi", labels: vietnamese },
]
const sizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]

const VISUALLY_HIDDEN = 1

const findCutContent = (hiddenWidth: number) =>
  [document.documentElement, ...document.body.querySelectorAll("*")]
    .filter(
      (element) =>
        (getComputedStyle(element).webkitLineClamp !== "none" &&
          element.scrollHeight > element.clientHeight) ||
        ((element === document.documentElement ||
          getComputedStyle(element).overflowX !== "visible") &&
          element.clientWidth > hiddenWidth &&
          element.scrollWidth > element.clientWidth &&
          !(
            window.innerWidth < 390 &&
            element.getAttribute("data-slot") === "table-container"
          ))
    )
    .map(
      (element) =>
        `${element.tagName} ${element.getAttribute("data-slot") ?? ""}: ${element.scrollWidth}x${element.scrollHeight} in ${element.clientWidth}x${element.clientHeight}`
    )

for (const { prefix, labels } of languages) {
  for (const viewport of sizes) {
    test(`nothing is cut at ${viewport.width} px${prefix && " in Vietnamese"}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport)
      const home = `/dashboard${prefix}`
      const visit = async (path: string) => {
        await page.goto(path)
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
        expect
          .soft(await page.evaluate(findCutContent, VISUALLY_HIDDEN), path)
          .toEqual([])
        if (viewport.width !== 1280 || /\/(accounts|faqs)$/.test(path)) return
        const extra = await page.evaluate(
          () =>
            document.documentElement.scrollHeight -
            document.documentElement.clientHeight
        )
        expect.soft(extra, `${path} fits one view`).toBeLessThanOrEqual(0)
      }
      await visit(`${prefix}/`)
      await visit(`${prefix}/nope`)
      await visit(`${prefix}/login`)
      await signIn(page, "chu", "password", labels)
      await expect(page).toHaveURL(new RegExp(`${home}/?$`))
      for (const path of ["/", "/faqs", "/accounts", "/password", "/nope"]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await visit(home + path)
      }
      await visit(`${prefix}/`)
    })
  }
}

for (const width of [768, 1024, 1280, 1440]) {
  test(`the menu opens with large text at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await setLargeText(page)
    await openAs(page, "lan", "/dashboard/")
    await page.getByRole("button", { name: "Show or hide the menu" }).click()
    await expect(page.getByRole("link", { name: "Password" })).toBeVisible()
    expect(
      await checkElements(
        page.locator("[data-slot=sidebar-menu-button]"),
        "[data-slot=sidebar-menu-button]",
        (rows) =>
          rows
            .filter((row) => row.scrollHeight > row.clientHeight)
            .map((row) => row.textContent)
      )
    ).toEqual([])
    await page.getByRole("link", { name: "Password" }).click()
    await expect(page).toHaveURL("/dashboard/password")
    await expect(page.getByRole("dialog")).toBeHidden()
    await page.getByRole("button", { name: "Show or hide the menu" }).click()
    await accountMenu(page).click()
    await page.getByRole("menuitem", { name: "Sign out" }).click()
    await expect(page).toHaveURL("/login")
  })
}

for (const isTouch of [false, true]) {
  test.describe(isTouch ? "with a finger" : "with a mouse", () => {
    test.use({ hasTouch: isTouch, isMobile: isTouch })

    test("the folded menu holds its buttons in one straight column", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1180, height: 820 })
      await openAs(page, "chu", "/dashboard/")
      await page.getByRole("button", { name: "Show or hide the menu" }).click()
      const bar = page.locator("[data-slot=sidebar-container]")
      const controls = bar.locator(
        "[data-slot=sidebar-trigger], [data-slot=sidebar-menu-button]"
      )
      const measure = async () => {
        const { x = 0, width = 0 } = (await bar.boundingBox()) ?? {}
        return (
          await requireElements(controls, "folded sidebar controls")
        ).evaluateAll(
          (nodes, { left, right, least }) =>
            nodes.flatMap((node) => {
              const box = node.getBoundingClientRect()
              const mark = node
                .querySelector("svg, [data-slot=avatar]")
                ?.getBoundingClientRect()
              const middle = mark ? mark.left + mark.width / 2 : 0
              return box.left < left ||
                box.right > right ||
                box.width < least ||
                box.height < least ||
                Math.abs(middle - (left + right) / 2) > 1
                ? [
                    `${node.textContent}: ${box.width}x${box.height} at ${box.left}, mark at ${middle}, bar to ${right}`,
                  ]
                : []
            }),
          { left: x, right: x + width, least: isTouch ? 44 : 32 }
        )
      }
      await expect.poll(measure).toEqual([])
    })
  })
}

const menuTexts = {
  "": {
    toggle: "Show or hide the menu",
    account: /^Account menu/,
    signOut: "Sign out",
    add: "Add question",
  },
  "/vi": {
    toggle: "Ẩn hoặc hiện menu",
    account: /^Menu tài khoản/,
    signOut: "Đăng xuất",
    add: "Thêm câu hỏi",
  },
}

for (const prefix of ["", "/vi"] as const) {
  for (const width of [320, 390]) {
    test(`large text fits ${width} px${prefix && " in Vietnamese"}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 640 })
      await setLargeText(page)
      const texts = menuTexts[prefix]
      const home = `/dashboard${prefix}`
      const expectFits = async (what: string) => {
        expect.soft(await findTooWide(page), what).toEqual([])
      }
      for (const path of ["/", "/nope", "/login"]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await page.goto(prefix + path)
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await expectFits(prefix + path)
      }
      await openAs(page, "chu", `${home}/password`)
      for (const path of ["/", "/accounts", "/nope", "/password"]) {
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await page.goto(home + path)
        // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
        await expectFits(home + path)
      }
      await page.goto(`${home}/faqs`)
      await page.getByRole("button", { name: texts.add }).click()
      await expect(page.getByRole("dialog")).toBeVisible()
      await expectFits("a dialog")
      await page.goto(`${prefix}/`)
      await expectFits("the first page, signed in")
      await page.goto(`${home}/password`)
      await expectFits(`${home}/password`)
      const menu = page.getByRole("dialog")
      const open = page.getByRole("button", { name: texts.toggle })
      await open.click()
      await expect(menu).toBeInViewport({ ratio: 1 })
      const close = menu.getByRole("button", { name: texts.toggle })
      await expect(close).toBeInViewport({ ratio: 1 })
      await close.click()
      await expect(menu).toBeHidden()

      await open.click()
      await menu.getByRole("button", { name: texts.account }).click()
      await expect(page.getByRole("menu")).toBeInViewport({ ratio: 1 })
      await expectFits("the account menu")
      await page.keyboard.press("Escape")
      await expect(page.getByRole("menu")).toBeHidden()

      const other = menu.getByRole("link", { name: prefix ? /^EN/ : /^VI/ })
      await expect(other).toBeInViewport({ ratio: 1 })
      await other.click()
      await expect(page.locator("html")).toHaveAttribute(
        "lang",
        prefix ? "en" : "vi"
      )
      const switched = menuTexts[prefix ? "" : "/vi"]
      await page.getByRole("button", { name: switched.toggle }).click()
      await accountMenu(page, switched.account).click()
      await page.getByRole("menuitem", { name: switched.signOut }).click()
      await expect(page).toHaveURL(/\/login$/)
    })
  }
}
