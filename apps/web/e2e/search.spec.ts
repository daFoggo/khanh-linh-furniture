import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdRequests } from "./helpers/hold-requests"
import { recordProblems } from "./helpers/problems"
import { stools } from "./helpers/shop"

const box = (page: Page) => page.getByRole("dialog", { name: "Tìm kiếm" })
const field = (page: Page) => box(page).getByRole("searchbox")
const results = (page: Page) => box(page).getByRole("listitem")

async function openBox(page: Page) {
  await page.goto("/danh-muc", { waitUntil: "networkidle" })
  await page.getByRole("banner").getByRole("link", { name: "Tìm kiếm" }).click()
  await expect(field(page)).toBeFocused()
}

test("the box shows the first six while typing, and Enter leads to all of them", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await openBox(page)
  await field(page).fill("don")
  await expect(results(page)).toHaveCount(6)
  await expect(results(page).first()).toContainText("Đôn 1")
  await expect(
    box(page).getByRole("link", { name: `Xem cả ${stools.length} món` })
  ).toBeVisible()
  await field(page).press("Enter")
  await expect(page).toHaveURL("/tim-kiem?q=don")
  await expect(box(page)).toBeHidden()
  await expect(
    page.getByRole("heading", { level: 1, name: "Tìm “don”" })
  ).toBeFocused()
  await page.getByRole("link", { name: "Trang sau" }).click()
  await expect(page).toHaveURL("/tim-kiem?q=don&trang=2")
  expect(problems).toEqual([])
})

test("a late answer to old words does not replace the new one", async ({
  page,
}) => {
  await openBox(page)
  const release = await holdRequests(page, /_serverFn.*(ban|b%C3%A0n)/i)
  const late = page.waitForResponse(/_serverFn.*(ban|b%C3%A0n)/i)
  const asked = page.waitForRequest(/_serverFn.*(ban|b%C3%A0n)/i)
  await field(page).fill("bàn")
  await asked
  await field(page).fill("đèn")
  await expect(results(page)).toHaveText([/Đèn Xanh/])
  release()
  await late
  await expect(results(page)).toHaveText([/Đèn Xanh/])
})

test("Escape closes the box and returns to the magnifier", async ({ page }) => {
  await openBox(page)
  await page.keyboard.press("Escape")
  await expect(box(page)).toBeHidden()
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Tìm kiếm" })
  ).toBeFocused()
})

test("opening the search dialog does not widen the page or scale cards", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/danh-muc", { waitUntil: "networkidle" })
  const gutter = await page.evaluate(
    () => getComputedStyle(document.documentElement).scrollbarGutter
  )
  const tile = page.locator("[data-slot=product-tile]").first()
  const before = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
  }))
  const beforeBox = await tile.boundingBox()
  await page.getByRole("banner").getByRole("link", { name: "Tìm kiếm" }).click()
  await expect(field(page)).toBeFocused()
  const after = await page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
  }))
  const afterBox = await tile.boundingBox()
  expect(gutter).toBe("stable")
  expect(after.clientWidth).toBe(before.clientWidth)
  expect(afterBox?.width).toBe(beforeBox?.width)
})

test("Ctrl+K opens search and arrow keys select a suggestion for Enter", async ({
  page,
}) => {
  await page.goto("/danh-muc", { waitUntil: "networkidle" })
  await page.keyboard.press("Control+k")
  await expect(field(page)).toBeFocused()
  await field(page).fill("đèn")
  await expect(results(page).first()).toContainText("Đèn Xanh")
  await field(page).press("ArrowDown")
  const selected = results(page).first().locator("[data-command-suggestion]")
  await expect(selected).toHaveAttribute("data-selected", "true")
  await field(page).press("Enter")
  await expect(page).toHaveURL(/\/san-pham\//)
  await expect(box(page)).toBeHidden()
})

test("Ctrl+K is ignored while focused in an input or while another dialog is open", async ({
  page,
}) => {
  await page.goto("/tim-kiem?q=sofa", { waitUntil: "networkidle" })
  await page.getByRole("main").getByRole("searchbox").focus()
  await page.keyboard.press("Control+k")
  await expect(box(page)).toBeHidden()

  await page
    .getByRole("banner")
    .getByRole("button", { name: /^Giỏ hàng/ })
    .click()
  await expect(page.getByRole("dialog", { name: "Giỏ hàng" })).toBeVisible()
  await page.keyboard.press("Control+k")
  await expect(box(page)).toBeHidden()
})

test("when the box cannot be loaded, the magnifier leads to the search page", async ({
  page,
}) => {
  await page.route(/search-dialog.*\.js/, (route) => route.abort())
  await page.goto("/", { waitUntil: "networkidle" })
  await page.getByRole("banner").getByRole("link", { name: "Tìm kiếm" }).click()
  await expect(page).toHaveURL("/tim-kiem")
})

test("words that find nothing lead to examples and to the best sellers", async ({
  page,
}) => {
  await page.goto("/tim-kiem?q=zzzz")
  const main = page.getByRole("main")
  await expect(main).toContainText("Không tìm thấy món nào")
  await expect(main.getByRole("link", { name: "bàn ăn" })).toHaveAttribute(
    "href",
    "/tim-kiem?q=b%C3%A0n+%C4%83n"
  )
  await expect(
    main.getByRole("region", { name: "Đang bán chạy" })
  ).toContainText("Ghế Đen")
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex"
  )
})

test("odd words are words, not a failure", async ({ page }) => {
  for (const words of ["2023", "true", "[1]", "a:*&'", "%00"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    const response = await page.goto(`/tim-kiem?q=${words}`)
    expect(response?.status(), words).toBe(200)
  }
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the search page finds, filters and sorts", async ({ page }) => {
    await page.goto("/danh-muc")
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Tìm kiếm" })
      .click()
    await page.getByRole("searchbox").fill("sofa dưới 10 triệu")
    await page.getByRole("button", { name: "Tìm", exact: true }).click()
    const names = page.getByRole("list").getByRole("heading", { level: 3 })
    await expect(names).toHaveText([
      "Sofa Vàng",
      "Sofa Hai Màu",
      "Sofa Nhiều Cỡ",
      "Sofa Hết Đen",
      "Sofa Cạn",
    ])
    await page
      .getByRole("combobox", { name: "Sắp xếp" })
      .selectOption("Giá cao trước")
    await page.getByRole("button", { name: "Sắp xếp" }).click()
    await expect(names.first()).toHaveText("Sofa Hết Đen")
    await expect(page.getByRole("searchbox")).toHaveValue("sofa dưới 10 triệu")
  })
})

async function type(page: Page, words: string) {
  await field(page).fill(words)
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        const { port1, port2 } = new MessageChannel()
        let turns = 0
        port1.addEventListener("message", () => {
          turns += 1
          if (turns === 3) done()
          else port2.postMessage(turns)
        })
        port1.start()
        port2.postMessage(turns)
      })
  )
}

async function openBoxOnAStoppedClock(page: Page) {
  await page.clock.install()
  await openBox(page)
  await page.clock.pauseAt(Date.now() + 60_000)
  const asked: string[] = []
  page.on("request", (sent) => {
    const url = decodeURIComponent(sent.url())
    if (url.includes('"k":["q"]')) asked.push(url)
  })
  return asked
}

test("words typed without a pause are asked once, 250 ms after the last key", async ({
  page,
}) => {
  const asked = await openBoxOnAStoppedClock(page)
  for (const end of "sofa góc".split("").keys()) {
    // oxlint-disable-next-line no-await-in-loop -- one key after the other
    await type(page, "sofa góc".slice(0, end + 1))
    // oxlint-disable-next-line no-await-in-loop -- the clock moves between two keys
    await page.clock.runFor(60)
  }
  expect(asked).toEqual([])
  await page.clock.runFor(250)
  await expect.poll(() => asked.length).toBe(1)
  await page.clock.resume()
  await expect(results(page).first()).toContainText("Sofa góc")
  expect(asked).toHaveLength(1)
})

test("typing again within 250 ms starts the wait again", async ({ page }) => {
  const asked = await openBoxOnAStoppedClock(page)
  await type(page, "đèn")
  await page.clock.runFor(200)
  await type(page, "đôn")
  await page.clock.runFor(200)
  expect(asked).toEqual([])
  await page.clock.runFor(100)
  await expect.poll(() => asked.length).toBe(1)
  await page.clock.resume()
  await expect(results(page)).toHaveCount(6)
  expect(asked).toHaveLength(1)
})

test("a box closed before the 250 ms are over asks nothing", async ({
  page,
}) => {
  const asked = await openBoxOnAStoppedClock(page)
  await type(page, "đèn")
  await page.clock.runFor(100)
  await page.keyboard.press("Escape")
  await page.clock.runFor(1000)
  await expect(box(page)).toBeHidden()
  await page.clock.runFor(1000)
  expect(asked).toEqual([])
})

test("Enter leads to the results before the 250 ms are over", async ({
  page,
}) => {
  const asked = await openBoxOnAStoppedClock(page)
  await type(page, "đèn")
  await field(page).press("Enter")
  await expect(page).toHaveURL(/\/tim-kiem\?q=/)
  await page.clock.runFor(1000)
  expect(asked).toEqual([])
})
