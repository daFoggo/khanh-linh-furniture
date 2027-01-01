import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"
import { checkElements } from "./helpers/elements"
import { recordProblems } from "./helpers/problems"
import { changeSeller, seller } from "./helpers/shop"

const zalo = `https://zalo.me/${seller.zalo}`
const header = (page: Page) => page.getByRole("banner")
const footer = (page: Page) => page.getByRole("contentinfo")
const button = (page: Page, name: "Menu" | "Sản phẩm") =>
  header(page).getByRole("button", { name })
const kinds = (page: Page) =>
  page
    .locator("[data-slot=nav-panel-content], [data-slot=drawer-popup]")
    .getByRole("navigation", { name: "Loại sản phẩm" })

const links = (
  page: Page,
  area: "header" | "footer" | "[data-slot=nav-panel-content]"
) =>
  checkElements(page.locator(`${area} a:visible`), `links in ${area}`, (all) =>
    all.map(
      (link) =>
        `${link.getAttribute("aria-label") ?? link.textContent.replace(/^\d+(?=Tất cả)/, "")} ${link.getAttribute("href")}`
    )
  )

const pages = ["Theo phòng /theo-phong", "Đang giảm /danh-muc/dang-giam"]
const kindsWithGoods = [
  "Bán chạy /danh-muc/ban-chay",
  "Sofa /danh-muc/sofa",
  "Ghế /danh-muc/ghe",
  "Bàn /danh-muc/ban",
  "Giường /danh-muc/giuong",
  "Đèn /danh-muc/den",
]

test("a visitor on a computer finds every page from the header", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await page.goto("/", { waitUntil: "networkidle" })
  await expect(button(page, "Menu")).toBeHidden()
  expect(await links(page, "header")).toEqual([
    "Khánh Linh /",
    ...pages,
    "Cẩm nang /bai-viet",
    "Hỗ trợ /ho-tro",
    "Tìm kiếm /tim-kiem",
    `Zalo ${zalo}`,
    "Đã lưu /da-luu",
  ])
  await expect(page.getByRole("link", { name: "Đăng nhập" })).toHaveCount(0)

  await button(page, "Sản phẩm").click()
  await expect(kinds(page).getByRole("link")).toHaveText([
    "Bán chạy",
    "Sofa",
    "Ghế",
    "Bàn",
    "Giường",
    "Đèn",
    /^\d+Tất cả$/,
  ])
  await kinds(page).getByRole("link", { name: "Tất cả" }).click()
  await expect(page).toHaveURL("/danh-muc")
  await expect(kinds(page)).toBeHidden()
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
  expect(problems).toEqual([])
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  for (const width of [820, 390, 320]) {
    test(`the menu opens at ${width} px and leads on`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.goto("/")
      await expect(button(page, "Sản phẩm")).toBeHidden()
      await expect(kinds(page)).toBeHidden()
      await button(page, "Menu").click()
      expect(await links(page, "[data-slot=nav-panel-content]")).toEqual([
        ...kindsWithGoods,
        "Tất cả /danh-muc",
        ...pages,
        "Cẩm nang /bai-viet",
        "Hỗ trợ /ho-tro",
        "Đã lưu /da-luu",
        `Zalo ${zalo}`,
      ])
      await kinds(page).getByRole("link", { name: "Tất cả" }).click()
      await expect(page).toHaveURL("/danh-muc")
    })
  }
})

test("a phone has Zalo in the header, in one line with the rest", async ({
  page,
}) => {
  for (const width of [820, 390, 320]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.setViewportSize({ width, height: 844 })
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.goto("/")
    const ask = header(page).getByRole("link", { name: "Zalo" })
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await expect(ask).toHaveAttribute("href", zalo)
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await expect(ask).toBeInViewport({ ratio: 1 })
    const [menu, box] = [
      // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
      await button(page, "Menu").boundingBox(),
      // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
      await ask.boundingBox(),
    ]
    expect(box?.y, `${width}`).toBe(menu?.y)
  }
})

test("the header of a computer is one line, on the narrowest window too", async ({
  page,
}) => {
  for (const width of [1440, 1280, 1024]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.setViewportSize({ width, height: 844 })
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.goto("/bai-viet")
    const [first, last] = [
      // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
      await button(page, "Sản phẩm").boundingBox(),
      // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
      await header(page).getByRole("link", { name: "Đã lưu" }).boundingBox(),
    ]
    expect(last?.y, `${width}`).toBe(first?.y)
  }
})

test("the keyboard opens the menu, walks into it and leaves with Escape", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/", { waitUntil: "networkidle" })
  await page.keyboard.press("Tab")
  await expect(
    page.getByRole("link", { name: "Đến phần nội dung" })
  ).toBeFocused()
  await button(page, "Menu").focus()
  await page.keyboard.press("Enter")
  await expect(kinds(page).getByRole("link").first()).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(kinds(page).getByRole("link").nth(1)).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(kinds(page)).toBeHidden()
  await expect(button(page, "Menu")).toBeFocused()
})

test("the photos of the menu wait until it opens", async ({ page }) => {
  const photos: string[] = []
  page.on("request", (request) => {
    if (request.url().includes("/anh/")) photos.push(request.url())
  })
  await page.goto("/danh-muc/khong-co/gi", { waitUntil: "networkidle" })
  expect(photos).toEqual([])
  await button(page, "Sản phẩm").click()
  await expect.poll(() => photos.length).toBe(6)
  expect(new Set(photos).size).toBe(6)
})

test("the footer follows the settings, and an empty one leaves no line", async ({
  page,
}) => {
  const address = "12 Phố Thử, Hà Nội"
  await page.goto("/")
  expect(await links(page, "footer")).toEqual([
    "0900 000 111 tel:0900000111",
    `Nhắn Zalo ${zalo}`,
    "hoi@shop.example mailto:hoi@shop.example",
    "Sofa /danh-muc/sofa",
    "Ghế /danh-muc/ghe",
    "Bàn /danh-muc/ban",
    "Giường /danh-muc/giuong",
    "Đèn /danh-muc/den",
    "Khác /danh-muc/khac",
    "Giao hàng, lắp đặt /ho-tro#giao-hang",
    "Bảo hành /ho-tro#bao-hanh",
    "Đổi trả /ho-tro#doi-tra",
    "Câu hỏi thường gặp /ho-tro#hoi-dap",
    "Showroom /ho-tro#showroom",
    "Cẩm nang /bai-viet",
    "Quyền riêng tư /ho-tro#quyen-rieng-tu",
    "Khiếu nại /ho-tro#khieu-nai",
    "Khánh Linh /",
  ])
  const owner = footer(page).getByRole("group", { name: "Người bán" })
  const empty = ["Người bán", seller.name, "Quyền riêng tư", "Khiếu nại"]
  await expect(owner.locator("> *")).toHaveText(empty)
  try {
    await changeSeller({ address, taxCode: "0101234567" })
    await page.reload()
    await expect(owner.locator("> *")).toHaveText([
      "Người bán",
      seller.name,
      address,
      "Mã số thuế: 0101234567",
      "Quyền riêng tư",
      "Khiếu nại",
    ])
  } finally {
    await changeSeller({})
  }
  await page.reload()
  await expect(owner.locator("> *")).toHaveText(empty)
})

test("a page that does not exist keeps the header and the footer", async ({
  page,
}) => {
  const response = await page.goto("/danh-muc/khong-co/gi")
  expect(response?.status()).toBe(404)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Không tìm thấy trang"
  )
  await expect(header(page)).toBeVisible()
  await expect(footer(page)).toBeVisible()
})

test("the name of the shop keeps one line at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/")
  const lines = await header(page)
    .locator("[data-slot=site-brand]")
    .evaluate((name) => {
      const words = document.createTreeWalker(name, NodeFilter.SHOW_TEXT)
      const tops = new Set<number>()
      while (words.nextNode()) {
        const text = document.createRange()
        text.selectNodeContents(words.currentNode)
        for (const { top } of text.getClientRects()) tops.add(Math.round(top))
      }
      return tops.size
    })
  expect(lines).toBe(1)
})

test("large text in the footer stays in its column on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await setLargeText(page)
  await page.goto("/")
  expect(
    await checkElements(
      page.locator("[data-slot=site-footer-group]"),
      "columns of the footer",
      (columns) =>
        columns.flatMap((column) => {
          const { right } = column.getBoundingClientRect()
          return Array.from(column.querySelectorAll("*")).flatMap((part) => {
            const text = document.createRange()
            text.selectNodeContents(part)
            const end = text.getBoundingClientRect().right
            return end > right + 1
              ? [`${part.textContent}: ${end} in ${right}`]
              : []
          })
        })
    )
  ).toEqual([])
})

test("the rows of all columns of the footer stand on the same lines, but for the large number", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const columns = await checkElements(
    page.locator("[data-slot=site-footer-group]"),
    "columns of the footer",
    (groups) =>
      groups.map((group) =>
        Array.from(group.children, (row) => {
          if (row.matches("[data-slot=site-footer-number]")) return "number"
          const text = document.createRange()
          const words = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
          text.selectNodeContents(words.nextNode() ?? row)
          const { bottom } = text.getBoundingClientRect()
          return Math.round(bottom - group.getBoundingClientRect().top)
        })
      )
  )
  const [longest = []] = columns.toSorted((a, b) => b.length - a.length)
  expect(columns).toEqual(
    columns.map((rows) =>
      rows.map((row, line) => (row === "number" ? row : longest[line]))
    )
  )
  expect(columns.flat().filter((row) => row === "number")).toHaveLength(1)
})

const widenLetters = (page: Page) =>
  page.evaluate(() => {
    document.documentElement.style.letterSpacing = "0.06em"
  })

const linesOfKinds = async (page: Page, path: string) => {
  await page.goto(path, { waitUntil: "networkidle" })
  await widenLetters(page)
  await button(page, "Menu").click()
  await expect(kinds(page)).toBeVisible()
  return checkElements(
    kinds(page).locator("[data-slot=shape-nav-label]"),
    "names of the kinds",
    (labels) =>
      labels.map((label) => {
        const text = document.createRange()
        text.selectNodeContents(label)
        const lines = Array.from(text.getClientRects(), ({ top }) => top)
        return { top: Math.min(...lines), lines: new Set(lines).size }
      })
  )
}

for (const { width, inFirstRow } of [
  { width: 320, inFirstRow: 3 },
  { width: 344, inFirstRow: 3 },
  { width: 360, inFirstRow: 4 },
  { width: 375, inFirstRow: 4 },
  { width: 390, inFirstRow: 4 },
]) {
  test(`${inFirstRow} kinds stand side by side at ${width} px, each name on one line with room to spare`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    const names = await linesOfKinds(page, "/")
    await expect(kinds(page).locator("[aria-current]")).toHaveCount(0)
    const withChosen = await linesOfKinds(page, "/danh-muc/ban-chay")
    await expect(kinds(page).locator("[aria-current]")).toHaveText("Bán chạy")
    for (const all of [names, withChosen]) {
      expect(all.map(({ lines }) => lines)).toEqual(all.map(() => 1))
      const [top = 0] = all.map((name) => name.top)
      const first = all.filter((name) => Math.abs(name.top - top) < 8)
      expect(first).toHaveLength(inFirstRow)
    }
  })
}

for (const { text, width } of [
  { text: "large", width: 390 },
  { text: "normal", width: 390 },
  { text: "normal", width: 1440 },
]) {
  test(`the menu opens ${width < 1024 ? "as a floating bottom drawer" : "below the header"} with ${text} text at ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 844 })
    if (text === "large") await setLargeText(page)
    await page.goto("/", { waitUntil: "networkidle" })
    await button(page, width < 1024 ? "Menu" : "Sản phẩm").click()
    if (width < 1024) {
      const menuDrawer = page.locator("[data-slot=drawer-popup]")
      await expect(menuDrawer).toBeVisible()
      await expect(
        menuDrawer.locator("[data-slot=drawer-swipe-handle]")
      ).toBeVisible()
      return
    }
    const menuPanel = page.locator("[data-slot=nav-panel-content]")
    await expect(menuPanel).toBeVisible()
    await menuPanel.evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished))
    )
    const [above, panel] = await Promise.all([
      header(page).boundingBox(),
      menuPanel.boundingBox(),
    ])
    if (!above || !panel) throw new Error("the header or the menu has no box")
    const gap = panel.y - above.y - above.height
    expect(gap).toBeGreaterThanOrEqual(0)
    expect(gap).toBeLessThan(16)
  })
}

test("hovering Sản phẩm opens the desktop menu without shifting header siblings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/", { waitUntil: "networkidle" })
  const siblings = ["Theo phòng", "Đang giảm", "Zalo"].map((name) =>
    header(page).getByRole("link", { name })
  )
  const before = await Promise.all(siblings.map((link) => link.boundingBox()))
  await button(page, "Sản phẩm").hover()
  await expect(kinds(page)).toBeVisible()
  const after = await Promise.all(siblings.map((link) => link.boundingBox()))
  for (let i = 0; i < siblings.length; i += 1) {
    expect(
      Math.abs((after[i]?.x ?? 0) - (before[i]?.x ?? 0))
    ).toBeLessThanOrEqual(0.5)
    expect(
      Math.abs((after[i]?.y ?? 0) - (before[i]?.y ?? 0))
    ).toBeLessThanOrEqual(0.5)
  }
})
