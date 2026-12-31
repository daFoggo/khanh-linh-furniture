import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"
import { linesIn, openAt, openPage, stopMotion, style } from "./measure"

const white = "rgb(255, 255, 255)"
const clear = "rgba(0, 0, 0, 0)"
const onlyChromium = "Only Chromium sets large text and forced colors"

const headerOf = (page: Page) =>
  page.getByTestId("khung").locator("[data-slot=site-header]")
const triggerOf = (page: Page) =>
  headerOf(page).getByRole("button", { name: "Sản phẩm" })
const panelOf = (page: Page) => page.locator("#khung-trang [popover]").first()
const strip = (page: Page, name: string) =>
  page.getByRole("navigation", { name, exact: true })

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error("Not on the page")
  return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

async function openPanel(page: Page, width: number, height: number) {
  await openAt(page, width, height)
  await stopMotion(page)
  await page.getByTestId("khung").evaluate((frame) => {
    frame.scrollIntoView({ block: "start" })
  })
  await triggerOf(page).click()
  await expect(panelOf(page)).toBeVisible()
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the products panel and the questions open", async ({
    page,
    browser,
    baseURL,
  }) => {
    const withScript = await browser.newContext({
      baseURL,
      javaScriptEnabled: true,
    })
    const drawn = await withScript.newPage()
    await openPage(drawn)
    const html = await drawn.content()
    await withScript.close()
    await page.route(`${baseURL}/`, (route) =>
      route.fulfill({ contentType: "text/html", body: html })
    )
    await page.goto("/")
    const link = panelOf(page).getByRole("link", { name: "Sofa" })
    await expect(link).toBeHidden()
    await triggerOf(page).click()
    await expect(link).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(link).toBeHidden()
    const answer = page.getByText("Giá giường chưa gồm nệm.")
    await expect(answer).toBeHidden()
    await page.getByText("Giá giường đã gồm nệm chưa?").click()
    await expect(answer).toBeVisible()
  })
})

for (const width of [1440, 820, 390, 320]) {
  test(`the panel stands right under its button and inside the window at ${width} px`, async ({
    page,
  }) => {
    await openPanel(page, width, 700)
    const [button, header, panel] = await Promise.all([
      boxOf(triggerOf(page)),
      boxOf(headerOf(page)),
      boxOf(panelOf(page)),
    ])
    expect(panel.y).toBeGreaterThan(header.bottom)
    expect(panel.y - button.bottom).toBeLessThanOrEqual(24)
    const clientWidth = await page.evaluate(
      () => document.documentElement.clientWidth
    )
    expect(panel.x).toBeCloseTo(width < 768 ? 16 : 40, 0)
    expect(clientWidth - panel.right).toBeCloseTo(width < 768 ? 16 : 40, 0)
    expect(panel.bottom).toBeLessThanOrEqual(700)
  })
}

test("on a low window the whole panel can be reached with the wheel", async ({
  page,
}) => {
  await openPanel(page, 390, 340)
  const panel = panelOf(page)
  expect((await boxOf(panel)).bottom).toBeLessThanOrEqual(340)
  await panel.hover()
  await page.mouse.wheel(0, 1200)
  const last = panel.getByRole("link").last()
  await expect
    .poll(async () => (await boxOf(last)).bottom)
    .toBeLessThanOrEqual((await boxOf(panel)).bottom)
})

test("the wheel does not move the page behind the end of the panel", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "WebKit on Windows passes it on")
  await openPanel(page, 844, 390)
  const panel = panelOf(page)
  await panel.hover()
  const start = await page.evaluate(() => scrollY)
  for (let step = 0; step < 6; step++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn of the wheel after the other
    await page.mouse.wheel(0, 200)
    // oxlint-disable-next-line no-await-in-loop -- a new turn starts once the last has ended
    await page.waitForTimeout(200)
  }
  expect(await panel.evaluate((node) => node.scrollTop)).toBeGreaterThan(0)
  expect(await page.evaluate(() => scrollY)).toBe(start)
})

for (const width of [1920, 1440, 1280]) {
  test(`the kinds in the panel fill one row evenly at ${width} px`, async ({
    page,
  }) => {
    await openPanel(page, width, 800)
    const panel = await boxOf(panelOf(page))
    const figures = panelOf(page).locator("[data-slot=shape-nav-figure]")
    const [first, last] = await Promise.all([
      boxOf(figures.first()),
      boxOf(figures.last()),
    ])
    expect(last.y).toBe(first.y)
    expect(
      Math.abs(first.x - panel.x - (panel.right - last.right))
    ).toBeLessThan(2)
  })
}

for (const width of [390, 320]) {
  test(`two short words stand on one line in the panel, with a little to spare, at ${width} px`, async ({
    page,
  }) => {
    await openPanel(page, width, 800)
    await page.addStyleTag({
      content: "[data-slot=shape-nav-label] { letter-spacing: 0.03em }",
    })
    const label = (text: string) =>
      boxOf(labelOf(panelOf(page).getByRole("link", { name: text })))
    expect((await label("Bán chạy")).height).toBe((await label("Sofa")).height)
  })
}

async function withoutAnchorPositioning(page: Page) {
  await page.addInitScript(() => {
    const supports = CSS.supports.bind(CSS)
    CSS.supports = (condition: string, value?: string) =>
      !condition.includes("position-area") &&
      (value === undefined ? supports(condition) : supports(condition, value))
  })
  await page.route(/\.css(\?|$)/, async (route) => {
    const response = await route.fetch()
    const css = (await response.text()).replaceAll("position-area", "no-area")
    await route.fulfill({ response, body: css })
  })
}

for (const [width, height] of [
  [1440, 800],
  [390, 800],
  [320, 800],
  [390, 340],
] as const) {
  test(`without anchors the panel hangs under the header, also while the page scrolls, at ${width} × ${height} px`, async ({
    page,
  }) => {
    await withoutAnchorPositioning(page)
    await openPanel(page, width, height)
    await expect(panelOf(page)).toHaveCSS("position-area", /^(none|)$/)
    const place = async () => {
      const [header, panel] = await Promise.all([
        boxOf(headerOf(page)),
        boxOf(panelOf(page)),
      ])
      return {
        under: Math.round(panel.y - Math.max(0, header.bottom)),
        inside: panel.bottom <= height,
      }
    }
    expect(await place()).toEqual({ under: 0, inside: true })
    for (const step of [300, -300]) {
      // oxlint-disable-next-line no-await-in-loop -- down, then back
      await page.evaluate((by) => scrollBy(0, by), step)
      // oxlint-disable-next-line no-await-in-loop -- down, then back
      await expect.poll(place).toEqual({ under: 0, inside: true })
    }
  })
}

test("without anchors the panel finds the header again after the notice above it has grown", async ({
  page,
}) => {
  await withoutAnchorPositioning(page)
  await openPanel(page, 390, 800)
  await page.keyboard.press("Escape")
  await page
    .getByRole("note")
    .filter({ hasText: "Giao và lắp" })
    .evaluate((notice) => {
      document.documentElement.style.overflowAnchor = "none"
      notice.style.height = "120px"
    })
  await page.keyboard.press("Enter")
  await expect(panelOf(page)).toBeVisible()
  const header = await boxOf(headerOf(page))
  expect(header.bottom).toBeGreaterThan(150)
  expect((await boxOf(panelOf(page))).y).toBeCloseTo(header.bottom, 0)
})

test("on a low window every link of the panel is whole when Tab reaches it", async ({
  page,
  browserName,
}) => {
  await openPanel(page, 390, 340)
  await page.keyboard.press("Escape")
  await page.keyboard.press("Enter")
  const links = panelOf(page).getByRole("link")
  await walkThereAndBack(page, browserName, triggerOf(page), await links.all())
})

test("nothing has a shadow, and the open panel is parted by its tone", async ({
  page,
}) => {
  await openPanel(page, 1440, 800)
  const shadows = await page.locator("#khung-trang").evaluate((section) =>
    [...section.querySelectorAll("*")]
      .filter((part) => {
        const { boxShadow } = getComputedStyle(part)
        return /rgb\(|(?:, |\/ )(?!0\))[\d.]+\)/.test(boxShadow)
      })
      .map((part) => part.getAttribute("data-slot"))
  )
  expect(shadows).toEqual([])
  const ground = await style(page.getByTestId("khung"), "background-color")
  expect(ground).toBe(white)
  expect(await style(panelOf(page), "background-color")).not.toBe(ground)
})

test("each kind in the panel has a photo of its own", async ({ page }) => {
  await openPanel(page, 1440, 800)
  const photos = await panelOf(page)
    .locator("img")
    .evaluateAll((images) => images.map((image) => image.getAttribute("src")))
  expect(photos).toHaveLength(7)
  expect(new Set(photos).size).toBe(7)
})

test("the panel closes when a link in it is pressed", async ({ page }) => {
  await openPanel(page, 1440, 800)
  await panelOf(page).getByRole("link", { name: "Sofa" }).click()
  await expect(panelOf(page)).toBeHidden()
})

test("the panel closes when the focus leaves it, forward and back", async ({
  page,
}) => {
  await openPanel(page, 1440, 800)
  const panel = panelOf(page)
  const next = headerOf(page).getByRole("link", { name: "Theo phòng" })
  const brand = headerOf(page).locator("[data-slot=site-brand]")
  await panel.getByRole("link").first().focus()
  await panel.getByRole("link").last().focus()
  await expect(panel).toBeVisible()
  await next.focus()
  await expect(panel).toBeHidden()
  await expect(next).toBeFocused()
  await triggerOf(page).click()
  await triggerOf(page).focus()
  await expect(panel).toBeVisible()
  await brand.focus()
  await expect(panel).toBeHidden()
  await expect(brand).toBeFocused()
})

test("Tab goes from the button through the panel to the next link", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Safari does not tab to links")
  await openPanel(page, 1440, 800)
  const panel = panelOf(page)
  const links = await panel.getByRole("link").count()
  for (let step = 0; step < links; step++) {
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await page.keyboard.press("Tab")
    // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
    await expect(panel.getByRole("link").nth(step)).toBeFocused()
  }
  await page.keyboard.press("Tab")
  await expect(
    headerOf(page).getByRole("link", { name: "Theo phòng" })
  ).toBeFocused()
  await expect(panel).toBeHidden()
})

test("Escape closes the panel and gives the focus back to its button", async ({
  page,
}) => {
  await openPanel(page, 1440, 800)
  await panelOf(page).getByRole("link").nth(2).focus()
  await page.keyboard.press("Escape")
  await expect(panelOf(page)).toBeHidden()
  await expect(triggerOf(page)).toBeFocused()
})

test("the button shows that its panel is open", async ({ page }) => {
  await openPanel(page, 1440, 800)
  await page.mouse.move(0, 700)
  await expect(triggerOf(page)).not.toHaveCSS("background-color", clear)
  await expect(triggerOf(page).locator("svg")).toHaveCSS("rotate", "180deg")
  await page.keyboard.press("Escape")
  await page.mouse.move(0, 700)
  await expect(triggerOf(page)).toHaveCSS("background-color", clear)
  await expect(triggerOf(page).locator("svg")).toHaveCSS("rotate", "none")
})

test("nothing in the frame has a line, the open panel neither, and it has an edge in forced colors", async ({
  page,
  browserName,
}) => {
  await openPanel(page, 1440, 800)
  await page.mouse.move(0, 0)
  expect(await linesIn(page, "#khung-trang")).toEqual([])
  if (browserName !== "chromium") return
  await page.emulateMedia({ forcedColors: "active" })
  const colors = await panelOf(page).evaluate((panel) => {
    const look = getComputedStyle(panel)
    return [look.borderTopWidth, look.borderTopColor === look.backgroundColor]
  })
  expect(colors).toEqual(["1px", false])
})

const ringOf = (link: Locator) =>
  link.evaluate((node) => {
    const look = getComputedStyle(node)
    const box = node.getBoundingClientRect()
    const reach =
      Number.parseFloat(look.outlineOffset) +
      Number.parseFloat(look.outlineWidth)
    const ring = {
      left: box.left - reach,
      right: box.right + reach,
      top: box.top - reach,
      bottom: box.bottom + reach,
    }
    const cuts: {
      left: number
      right: number
      top?: number
      bottom?: number
    }[] = [{ left: 0, right: document.documentElement.clientWidth }]
    for (let up = node.parentElement; up; up = up.parentElement)
      if (up !== document.body && getComputedStyle(up).overflowX !== "visible")
        cuts.push(up.getBoundingClientRect())
    return {
      width: look.outlineStyle === "none" ? 0 : look.outlineWidth,
      clips: cuts.length,
      isWhole: cuts.every(
        ({ left, right, top = -Infinity, bottom = Infinity }) =>
          ring.left >= left &&
          ring.right <= right &&
          ring.top >= top &&
          ring.bottom <= bottom
      ),
    }
  })

async function walkThereAndBack(
  page: Page,
  browserName: string,
  start: Locator,
  links: Locator[]
) {
  const isSafari = browserName === "webkit"
  await start.focus()
  await page.keyboard.press("Shift")
  for (const [press, order] of [
    ["Tab", links],
    ["Shift+Tab", links.toReversed().slice(1)],
  ] as const)
    for (const link of order) {
      // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
      await (isSafari ? link.focus() : page.keyboard.press(press))
      // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
      await expect(link).toBeFocused()
      // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
      await expect
        .poll(() => ringOf(link))
        .toEqual({ width: "2px", clips: 2, isWhole: true })
    }
}

for (const width of [820, 390, 320]) {
  test(`every kind is whole, with its ring, when Tab reaches it at ${width} px`, async ({
    page,
    browserName,
  }) => {
    await openAt(page, width, 800)
    await stopMotion(page)
    const links = await strip(page, "Loại món").getByRole("link").all()
    const before = headerOf(page)
      .locator("[data-slot=site-header-actions]")
      .locator(":is(a, button):visible")
      .last()
    await walkThereAndBack(page, browserName, before, links)
  })
}

test("a kind half in sight stays under the pointer that presses it", async ({
  page,
}) => {
  await openAt(page, 390, 800)
  const list = strip(page, "Loại món").getByRole("list")
  await list.scrollIntoViewIfNeeded()
  await list.evaluate((node) => {
    node.scrollLeft = 0
  })
  const half = strip(page, "Loại món").getByRole("link").nth(3)
  const { x, y, right } = await boxOf(half)
  expect(right).toBeGreaterThan(390)
  await page.mouse.move(x + 10, y + 20)
  await page.mouse.down()
  expect((await boxOf(half)).x).toBe(x)
  await page.mouse.up()
  await expect(page).toHaveURL(/#khung-trang$/)
})

for (const width of [390, 320]) {
  test(`at the ends of the scrolling strip the focus ring is whole at ${width} px`, async ({
    page,
  }) => {
    await openAt(page, width, 800)
    await stopMotion(page)
    const links = strip(page, "Loại món").getByRole("link")
    await page.keyboard.press("Tab")
    for (const link of [links.last(), links.first()]) {
      // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
      await link.focus()
      // oxlint-disable-next-line no-await-in-loop -- the focus is in one place at a time
      await expect
        .poll(() => ringOf(link))
        .toEqual({ width: "2px", clips: 2, isWhole: true })
    }
  })
}

for (const width of [
  1000, 834, 820, 768, 744, 700, 640, 560, 480, 430, 390, 375, 360, 320,
]) {
  test(`the strip shows a part of the next kind at ${width} px, and the wheel reaches the last`, async ({
    page,
  }) => {
    await openAt(page, width, 800)
    await stopMotion(page)
    const nav = strip(page, "Loại món")
    await nav.scrollIntoViewIfNeeded()
    await nav.getByRole("list").evaluate((list) => {
      list.scrollLeft = 0
    })
    const visible = await nav
      .locator("[data-slot=shape-nav-figure]")
      .evaluateAll((figures) =>
        figures.map((figure) => {
          const { left, width: wide } = figure.getBoundingClientRect()
          const end = document.documentElement.clientWidth
          return Math.max(0, Math.min(1, (end - left) / wide))
        })
      )
    const part = visible.find((share) => share < 1) ?? 0
    expect(part).toBeGreaterThan(0.2)
    expect(part).toBeLessThan(0.8)
    await nav.hover()
    await page.mouse.wheel(3000, 0)
    await expect
      .poll(async () => (await boxOf(nav.getByRole("link").last())).right)
      .toBeLessThanOrEqual(width)
  })
}

test("a strip opens with the chosen kind in sight", async ({ page }) => {
  await openAt(page, 390, 800)
  const chosen = strip(page, "Đang ở loại cuối").locator("[aria-current]")
  const { x, right } = await boxOf(chosen)
  expect(x).toBeGreaterThanOrEqual(0)
  expect(right).toBeLessThanOrEqual(390)
})

test("the strip follows the chosen kind on the open page, and leaves the focus", async ({
  page,
}) => {
  await openAt(page, 390, 800)
  const links = strip(page, "Loại món").getByRole("link")
  const next = links.last()
  await links.first().evaluate((link) => {
    link.focus({ preventScroll: true })
  })
  await next.evaluate((link) => {
    const old = link.closest("nav")?.querySelector("[aria-current]")
    old?.removeAttribute("aria-current")
    link.setAttribute("aria-current", "page")
  })
  await expect
    .poll(async () => (await boxOf(next)).right)
    .toBeLessThanOrEqual(390)
  await expect(links.first()).toBeFocused()
})

test("the open page is ink and bold in the header, and its neighbours stand where they stood", async ({
  page,
}) => {
  await openAt(page, 1440, 800)
  await stopMotion(page)
  const link = (name: string) =>
    headerOf(page).getByRole("link", { name, exact: true })
  const [open, other] = [link("Hỗ trợ"), link("Theo phòng")]
  const ink = await style(
    page.locator("[data-slot=site-footer]"),
    "background-color"
  )
  await expect(open).toHaveCSS("background-color", ink)
  await expect(open).toHaveCSS("color", white)
  await expect(open).toHaveCSS("font-weight", "600")
  await expect(other).toHaveCSS("background-color", clear)
  await expect(other).toHaveCSS("font-weight", "500")
  const places = () =>
    headerOf(page)
      .locator("[data-slot=site-nav] :is(a, button)")
      .evaluateAll((parts) =>
        parts.map((part) => {
          const { left, width } = part.getBoundingClientRect()
          return [left, width]
        })
      )
  const before = await places()
  const move = async (from: Locator, to: Locator) => {
    await from.evaluate((node) => {
      node.removeAttribute("aria-current")
    })
    await to.evaluate((node) => {
      node.setAttribute("aria-current", "page")
    })
    await expect(to).toHaveCSS("background-color", ink)
    await expect(to).toHaveCSS("font-weight", "600")
    expect(await places()).toEqual(before)
  }
  await move(open, other)
  await move(other, triggerOf(page))
})

test("when search is the open page at 1440 px, the search field keeps its icon readable and is not a black bar", async ({
  page,
}) => {
  await openAt(page, 1440, 800)
  await stopMotion(page)
  const search = headerOf(page).locator("[data-slot=site-search-link]")
  const ink = await style(
    page.locator("[data-slot=site-footer]"),
    "background-color"
  )
  await search.evaluate((node) => {
    node.setAttribute("aria-current", "page")
  })
  const bg = await style(search, "background-color")
  const icon = await style(search.locator("svg"), "color")
  expect(bg).not.toBe(ink)
  expect(icon).not.toBe(bg)
})

test("a long shop name breaks into lines beside its buttons", async ({
  page,
}) => {
  await openAt(page, 320, 800)
  const header = page.locator("[data-slot=site-header]").last()
  const [brand, button] = await Promise.all([
    boxOf(header.getByRole("link").first()),
    boxOf(header.locator("[data-slot=site-search-link]")),
  ])
  expect(brand.height).toBeGreaterThan(44)
  expect(button.x).toBeGreaterThan(brand.right)
  expect(button.y).toBeLessThan(brand.bottom)
})

test("the columns of the footer share its width", async ({ page }) => {
  await openAt(page, 1440, 800)
  const columns = await page
    .locator("[data-slot=site-footer-group]")
    .evaluateAll((groups) =>
      groups.map((group) => Math.round(group.getBoundingClientRect().width))
    )
  expect(Math.min(...columns)).toBeGreaterThan(250)
  expect(new Set(columns).size).toBe(1)
})

const labelOf = (link: Locator) => link.locator("[data-slot=shape-nav-label]")
const shapeOf = (link: Locator) => link.locator("[data-slot=shape]")
const figureOf = (link: Locator) => link.locator("[data-slot=shape-nav-figure]")

test("the chosen kind has a label of ink, the others none", async ({
  page,
}) => {
  await openPage(page)
  await stopMotion(page)
  const ink = await style(page.locator("body"), "color")
  const links = strip(page, "Loại món").getByRole("link")
  const chosen = links.filter({ hasText: "Sofa" })
  await expect(labelOf(chosen)).toHaveCSS("background-color", ink)
  await expect(labelOf(chosen)).toHaveCSS("color", white)
  await expect(labelOf(links.filter({ hasText: "Bàn" }))).toHaveCSS(
    "background-color",
    clear
  )
})

test("the kind without a tone turns to ink under the mouse and when chosen, a photo never does", async ({
  page,
}) => {
  await openPage(page)
  await stopMotion(page)
  const ink = await style(page.locator("body"), "color")
  const all = strip(page, "Loại món").getByRole("link", { name: "Tất cả" })
  await expect(shapeOf(all)).not.toHaveCSS("background-color", ink)
  await all.hover()
  await expect(shapeOf(all)).toHaveCSS("background-color", ink)
  await expect(figureOf(all)).toHaveCSS("color", white)
  const chosen = strip(page, "Tên dài").locator("[aria-current]")
  await expect(shapeOf(chosen)).toHaveCSS("background-color", ink)
  await expect(figureOf(chosen)).toHaveCSS("color", white)
  const photo = strip(page, "Tên dài").getByRole("link", { name: "Kệ" })
  await photo.hover()
  await expect(shapeOf(photo)).not.toHaveCSS("background-color", ink)
})

test("no kinds: nothing to see or to hear; one kind stands at the margin", async ({
  page,
}) => {
  await openPage(page)
  await expect(page.locator("[aria-label='Không có loại nào']")).toHaveCSS(
    "display",
    "none"
  )
  const one = strip(page, "Một loại")
  await expect(one.getByRole("listitem")).toHaveCount(1)
  const [figure, title] = await Promise.all([
    boxOf(figureOf(one.getByRole("link"))),
    boxOf(page.locator("#khung-trang h2").first()),
  ])
  expect(figure.x).toBeCloseTo(title.x, 0)
})

const cutWords = (page: Page) =>
  page.evaluate(() => {
    const words = document.createTreeWalker(
      document.querySelector("#khung-trang") ?? document.body,
      NodeFilter.SHOW_TEXT
    )
    const { scrollWidth } = document.documentElement
    const found = scrollWidth > innerWidth ? [`the page: ${scrollWidth}`] : []
    while (words.nextNode()) {
      const { currentNode: node } = words
      const parent = node.parentElement?.closest(
        "a, button, summary, p, h2, div"
      )
      if (!parent || parent.matches("[data-slot=skip-link]")) continue
      const isOnlyHeard =
        node.parentElement &&
        getComputedStyle(node.parentElement).clipPath !== "none"
      if (isOnlyHeard) continue
      for (const { 0: word, index } of (node.textContent ?? "").matchAll(
        /\S+/g
      )) {
        const range = document.createRange()
        range.setStart(node, index)
        range.setEnd(node, index + word.length)
        const lines = [...range.getClientRects()].filter(
          ({ width }) => width > 0
        )
        const box = parent.getBoundingClientRect()
        if (
          lines.some(
            ({ left, right }) => left < box.left - 1 || right > box.right + 1
          )
        )
          found.push(`${word} leaves its box`)
        if (new Set(lines.map(({ top }) => Math.round(top))).size > 1)
          found.push(word)
      }
    }
    return found
  })

for (const width of [1440, 820, 390, 320]) {
  test(`no word is cut and nothing is wider than ${width} px`, async ({
    page,
  }) => {
    await openAt(page, width, 800)
    expect(await cutWords(page)).toEqual([])
  })
}

test("with text at 200% no word is cut at 320 px, and the header leaves the page free", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", onlyChromium)
  await setLargeText(page)
  await openPanel(page, 320, 568)
  expect(await cutWords(page)).toEqual([])
  const panel = await boxOf(panelOf(page))
  expect(panel.bottom).toBeLessThanOrEqual(568)
  expect(panel.height).toBeGreaterThan(150)
  await expect(headerOf(page)).toHaveCSS("position", "static")
})

test("the header stays at the top of a tall window", async ({ page }) => {
  await openAt(page, 390, 700)
  const header = headerOf(page)
  await page.getByTestId("khung").evaluate((frame) => {
    scrollTo(0, frame.getBoundingClientRect().top + scrollY + 300)
  })
  await expect.poll(async () => (await boxOf(header)).y).toBe(0)
})

test.describe("with a finger", () => {
  test.use({ hasTouch: true, isMobile: true })

  test("every target is 44 px high and wide", async ({ page }) => {
    await openAt(page, 320, 700)
    await triggerOf(page).tap()
    await expect(panelOf(page)).toBeVisible()
    await expect
      .poll(() =>
        page
          .locator(
            "#khung-trang :is(a, button, summary):not([data-slot=alert] a, [data-slot=skip-link])"
          )
          .evaluateAll((targets) =>
            targets
              .filter((target) => target.checkVisibility())
              .map((target) => {
                const { width, height } = target.getBoundingClientRect()
                return { name: target.textContent, width, height }
              })
              .filter(({ width, height }) => width < 44 || height < 44)
          )
      )
      .toEqual([])
  })
})

test("a section takes its name from its title, twice the same title too", async ({
  page,
}) => {
  await openPage(page)
  await expect(
    page.getByRole("region", { name: "Bán chạy tuần này" })
  ).toBeVisible()
  const ids = await page
    .locator("#khung-trang [data-slot=section]")
    .evaluateAll((sections) =>
      sections.map((section) => section.getAttribute("aria-labelledby"))
    )
  expect(ids.length).toBeGreaterThanOrEqual(3)
  expect(new Set(ids).size).toBe(ids.length)
})

test("a skip link goes where the app says, and adds nothing to the history", async ({
  page,
}) => {
  await openPage(page)
  const skip = page.getByRole("link", { name: "Tới danh sách món" })
  await expect(skip).toHaveAttribute("href", "#danh-sach-mon")
  await expect(skip).toHaveAttribute("data-testid", "bo-qua")
  await skip.focus()
  await expect.poll(async () => (await boxOf(skip)).height).toBeGreaterThan(30)
  await expect(skip).toHaveCSS("outline-style", "solid")
  await expect(skip).toHaveCSS("box-shadow", "none")
  const before = await page.evaluate(() => history.length)
  await page.keyboard.press("Enter")
  const target = page.locator("#danh-sach-mon")
  await expect(target).toBeFocused()
  await expect(target).toBeInViewport()
  await expect(skip).toHaveAttribute("data-pressed", "")
  expect(await page.evaluate(() => history.length)).toBe(before)
})

test("a skip link reaches an id with accents or a number first", async ({
  page,
}) => {
  await openPage(page)
  const skip = page.getByRole("link", { name: "Tới danh sách món" })
  const target = page.locator("[data-slot=section]").first()
  for (const id of ["sản-phẩm", "3-phòng"]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await target.evaluate((node, name) => {
      node.id = name
    }, id)
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await skip.evaluate((link, name) => {
      link.setAttribute("href", `#${name}`)
    }, id)
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await skip.focus()
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await page.keyboard.press("Enter")
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await expect(target).toBeFocused()
    expect(new URL(page.url()).hash).toBe("")
  }
})

test("selected text on ink stays dark on its yellow", async ({ page }) => {
  await openPage(page)
  const ink = await style(page.locator("body"), "color")
  const colors = await page
    .locator("#khung-trang :is([role=note], [data-slot=site-footer])")
    .evaluateAll((surfaces) =>
      surfaces.flatMap((surface) =>
        [surface, ...surface.querySelectorAll("*")].map(
          (part) => getComputedStyle(part, "::selection").color
        )
      )
    )
  expect(colors.length).toBeGreaterThan(10)
  expect([...new Set(colors)]).toEqual([ink])
})

test("on ink every text of the notice and the footer is light, also a link under the mouse, and the ring is white", async ({
  page,
}) => {
  await openPage(page)
  await stopMotion(page)
  const ink = await style(page.locator("body"), "color")
  for (const surface of [
    page.getByRole("note").filter({ hasText: "Giao và lắp" }),
    page.locator("[data-slot=site-footer]"),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await expect(surface).toHaveCSS("background-color", ink)
    const link = surface.getByRole("link").last()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await link.hover()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await expect(link).toHaveCSS("color", white)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await page.keyboard.press("Tab")
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await link.focus()
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    await expect(link).toHaveCSS("outline-color", white)
    // oxlint-disable-next-line no-await-in-loop -- one mouse
    const dark = await surface.evaluate((node, color) => {
      const parts = [node, ...node.querySelectorAll("*")]
      return parts
        .filter((part) => getComputedStyle(part).color === color)
        .map((part) => part.textContent)
    }, ink)
    expect(dark).toEqual([])
  }
})

test("the notice runs from edge to edge with straight corners", async ({
  page,
}) => {
  await openAt(page, 390, 800)
  const notice = page.getByRole("note").filter({ hasText: "Giao và lắp" })
  await expect(notice).toHaveCSS("border-top-left-radius", "0px")
  const box = await boxOf(notice)
  expect([box.x, box.width]).toEqual([
    0,
    await page.evaluate(() => document.documentElement.clientWidth),
  ])
})

const heightWhileOpening = async (page: Page) => {
  const item = page
    .locator("details")
    .filter({ hasText: "Cầu thang hẹp, không có thang máy thì sao?" })
  const start = (await boxOf(item)).height
  await item.locator("summary").click()
  const first = (await boxOf(item)).height
  await page.waitForTimeout(500)
  return { start, first, end: (await boxOf(item)).height }
}

test("a question opens at once when the visitor wants no motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await openPage(page)
  const { start, first, end } = await heightWhileOpening(page)
  expect(end).toBeGreaterThan(start + 20)
  expect(first).toBe(end)
})

test("the sign of an open question turns, and the keyboard opens it", async ({
  page,
}) => {
  await openPage(page)
  await stopMotion(page)
  const title = page
    .locator("summary")
    .filter({ hasText: "Giá giường đã gồm nệm chưa?" })
  await expect(title.locator("svg")).toHaveCSS("rotate", "none")
  await title.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByText("Giá giường chưa gồm nệm.")).toBeVisible()
  await expect(title.locator("svg")).toHaveCSS("rotate", "45deg")
})

test("with forced colors the chosen page and the chosen kind stand out, and the footer has an edge", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", onlyChromium)
  await openPage(page)
  await page.emulateMedia({ forcedColors: "active" })
  await stopMotion(page)
  const canvas = await style(page.locator("body"), "background-color")
  const links = strip(page, "Loại món").getByRole("link")
  for (const chosen of [
    headerOf(page).getByRole("link", { name: "Hỗ trợ" }),
    labelOf(links.filter({ hasText: "Sofa" })),
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    const color = await style(chosen, "background-color")
    expect(color).not.toBe(clear)
    expect(color).not.toBe(canvas)
  }
  const footer = page.locator("[data-slot=site-footer]")
  await expect(footer).toHaveCSS("border-top-width", "1px")
  expect(await style(footer, "border-top-color")).not.toBe(
    await style(footer, "background-color")
  )
})
