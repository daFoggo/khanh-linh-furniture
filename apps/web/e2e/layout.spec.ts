import { expect, test } from "@playwright/test"
import type { Locator } from "@playwright/test"

import { findTooWide, setLargeText } from "../../../tooling/large-text"
import { checkElements, requireElements } from "./helpers/elements"
import { longName, sofa } from "./helpers/products"
import { article } from "./helpers/shop"
import { accountMenu, openAs, signIn } from "./helpers/sign-in"

const sizes = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
]

const VISUALLY_HIDDEN = 1

const leftOf = (part: Locator) =>
  part.evaluate((node) => node.getBoundingClientRect().left)

const isOneView = (path: string) =>
  path === "/login" ||
  /^\/dashboard(?!\/(accounts|faqs|products(\/.*)?)$)/.test(path)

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
          !element.matches(
            "[data-slot=shape-nav-list], [data-slot=feature-row]"
          ) &&
          !(
            window.innerWidth < 390 &&
            element.getAttribute("data-slot") === "table-container"
          ) &&
          element.getAttribute("data-slot") !== "product-gallery-stage" &&
          element.getAttribute("data-slot") !== "dock-title")
    )
    .map(
      (element) =>
        `${element.tagName} ${element.getAttribute("data-slot") ?? ""}: ${element.scrollWidth}x${element.scrollHeight} in ${element.clientWidth}x${element.clientHeight}`
    )

for (const viewport of sizes) {
  test(`nothing is cut at ${viewport.width} px`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const visit = async (path: string) => {
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      expect
        .soft(await page.evaluate(findCutContent, VISUALLY_HIDDEN), path)
        .toEqual([])
      if (viewport.width !== 1280 || !isOneView(path)) return
      const extra = await page.evaluate(
        () =>
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight
      )
      expect.soft(extra, `${path} fits one view`).toBeLessThanOrEqual(0)
    }
    await visit("/")
    await visit("/danh-muc")
    await visit("/danh-muc/sofa?mau=den")
    await visit("/tim-kiem?q=sofa")
    await visit("/da-luu")
    await visit(`/san-pham/${sofa}`)
    await visit(`/san-pham/${longName}`)
    await visit("/theo-phong/phong-khach")
    await visit("/ho-tro")
    await visit("/bai-viet")
    await visit(`/bai-viet/${article}`)
    await visit("/nope")
    await visit("/login")
    await signIn(page, "chu")
    await expect(page).toHaveURL(/\/dashboard\/?$/)
    for (const path of [
      "/",
      "/products",
      "/products/new",
      "/faqs",
      "/accounts",
      "/password",
      "/nope",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await visit(`/dashboard${path}`)
    }
  })
}

for (const width of [768, 1024, 1280, 1440]) {
  test(`the menu opens with large text at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await setLargeText(page)
    await openAs(page, "lan", "/dashboard/")
    await page.getByRole("button", { name: "Ẩn hoặc hiện menu" }).click()
    await expect(page.getByRole("link", { name: "Mật khẩu" })).toBeVisible()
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
    await page.getByRole("link", { name: "Mật khẩu" }).click()
    await expect(page).toHaveURL("/dashboard/password")
    await expect(page.getByRole("dialog")).toBeHidden()
    await page.getByRole("button", { name: "Ẩn hoặc hiện menu" }).click()
    await accountMenu(page).click()
    await page.getByRole("menuitem", { name: "Đăng xuất" }).click()
    await expect(page).toHaveURL("/login")
  })
}

for (const isTouch of [false, true])
  test.describe(isTouch ? "a phone" : "a narrow window", () => {
    test.use({ hasTouch: isTouch, isMobile: isTouch })

    test("the menu icon, the title and the card share their left edge, and no lone heading stands over the rows", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await openAs(page, "chu", "/dashboard/accounts")
      const card = await leftOf(page.locator("[data-slot=card]"))
      const icon = page.locator("[data-slot=sidebar-trigger] svg path").first()
      expect(Math.abs((await leftOf(icon)) - card)).toBeLessThanOrEqual(1.5)
      expect(await leftOf(page.getByRole("heading", { level: 1 }))).toBe(card)
      const heads = page.getByRole("columnheader")
      await expect(heads.first()).toHaveText("Tên")
      expect(
        await page
          .locator("[data-slot=table-header]")
          .evaluate((head) => head.getBoundingClientRect().height)
      ).toBeLessThan(2)
    })
  })

test("the account menu repeats the name only when the bar is folded", async ({
  page,
}) => {
  await openAs(page, "lan", "/dashboard/")
  const label = page.locator("[data-slot=dropdown-menu-label]")
  const item = page.getByRole("menuitem", { name: "Đăng xuất" })
  await accountMenu(page).click()
  await expect(item).toBeVisible()
  await expect(label).toHaveCount(0)
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Ẩn hoặc hiện menu" }).click()
  await accountMenu(page).click()
  await expect(label).toContainText("lan@example.test")
})

for (const isTouch of [false, true]) {
  test.describe(isTouch ? "with a finger" : "with a mouse", () => {
    test.use({ hasTouch: isTouch, isMobile: isTouch })

    test("the folded menu holds its buttons in one straight column", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 1180, height: 820 })
      await openAs(page, "chu", "/dashboard/")
      await page.getByRole("button", { name: "Ẩn hoặc hiện menu" }).click()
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

for (const width of [320, 390]) {
  test(`large text fits ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await setLargeText(page)
    const expectFits = async (what: string) => {
      expect.soft(await findTooWide(page), what).toEqual([])
    }
    for (const path of [
      "/",
      "/danh-muc/sofa?mau=den",
      "/tim-kiem?q=zzzz",
      "/da-luu",
      "/danh-muc",
      `/san-pham/${sofa}`,
      `/san-pham/${longName}`,
      "/theo-phong/phong-khach",
      "/ho-tro",
      "/bai-viet",
      `/bai-viet/${article}`,
      "/nope",
      "/login",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await page.goto(path)
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await expectFits(path)
    }
    await openAs(page, "chu", "/dashboard/password")
    for (const path of [
      "/",
      "/products",
      "/products/new",
      "/accounts",
      "/nope",
      "/password",
    ]) {
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await page.goto(`/dashboard${path}`)
      // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
      await expectFits(`/dashboard${path}`)
    }
    await page.goto("/dashboard/faqs")
    await page.getByRole("button", { name: "Thêm câu hỏi" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expectFits("a dialog")
    await page.goto("/dashboard/password")
    await expectFits("/dashboard/password")
    const menu = page.getByRole("dialog")
    const open = page.getByRole("button", { name: "Ẩn hoặc hiện menu" })
    await open.click()
    await expect(menu).toBeInViewport({ ratio: 1 })
    const close = menu.getByRole("button", { name: "Ẩn hoặc hiện menu" })
    await expect(close).toBeInViewport({ ratio: 1 })
    await close.click()
    await expect(menu).toBeHidden()

    await open.click()
    await menu.getByRole("button", { name: /^Menu tài khoản/ }).click()
    await expect(page.getByRole("menu")).toBeInViewport({ ratio: 1 })
    await expectFits("the account menu")
    await page.keyboard.press("Escape")
    await expect(page.getByRole("menu")).toBeHidden()
    await menu.getByRole("button", { name: /^Menu tài khoản/ }).click()
    const item = page.getByRole("menuitem", { name: "Đăng xuất" })
    await expect(item).toBeInViewport({ ratio: 1 })
    await item.click()
    await expect(page).toHaveURL(/\/login$/)
  })
}
