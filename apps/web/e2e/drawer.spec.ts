import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { setLargeText } from "../../../tooling/large-text"
import { atRest, edges, putFinger, swipe } from "../../../tooling/swipe"
import { hideFaq, newFaq } from "./helpers/faqs"
import { holdRequests } from "./helpers/hold-requests"
import { newPerson } from "./helpers/people"
import { openAs } from "./helpers/sign-in"

const phone = { width: 390, height: 844 }
const desktop = { width: 1280, height: 720 }
const sideways = { width: 844, height: 390 }
const down = { x: 0, y: 300 }

const drawer = (page: Page) => page.locator("[data-slot=drawer-popup]")
const body = (page: Page) => page.locator("[data-slot=drawer-body]")
const title = (page: Page) => drawer(page).getByRole("heading")
const question = (page: Page) => drawer(page).getByLabel("Câu hỏi")
const button = (page: Page, name: string) =>
  drawer(page).getByRole("button", { name, exact: true })
const ask = (page: Page) =>
  page.getByRole("alertdialog", { name: "Bỏ phần đang gõ?" })
const add = (page: Page) =>
  page.getByRole("main").getByRole("button", { name: "Thêm câu hỏi" })

async function choose(page: Page, name: string, item: string) {
  await page.getByRole("button", { name: `Việc với ${name}` }).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}

async function openNew(page: Page, size = page.viewportSize() ?? desktop) {
  await page.setViewportSize(size)
  await openAs(page, "lan", "/dashboard/faqs")
  await add(page).click()
  await expect(drawer(page)).toBeVisible()
  await atRest(page)
}

const windows = [
  { path: "faqs", item: "", name: "Thêm câu hỏi" },
  { path: "faqs", item: "Sửa", name: "Sửa câu hỏi" },
  { path: "faqs", item: "Lịch sử", name: /^Lịch sử/ },
  { path: "accounts", item: "", name: "Thêm người" },
  { path: "accounts", item: "Sửa", name: /^Sửa/ },
  { path: "accounts", item: "Đặt lại mật khẩu", name: /^Đặt lại mật khẩu/ },
]

const watchSlide = (page: Page) =>
  page.evaluate(() => {
    const read = () => {
      const box = document.querySelector("[data-slot=drawer-popup]")
      const slide = box
        ?.getAnimations()
        .find(
          (one) =>
            one instanceof CSSTransition &&
            one.transitionProperty === "transform"
        )
      if (!box || !slide) return
      observer.disconnect()
      const end = Number(slide.effect?.getComputedTiming().endTime)
      const way = [0, end / 4].map((time) => {
        slide.currentTime = time
        const { left, top } = box.getBoundingClientRect()
        return [Math.round(left), Math.round(top)]
      })
      slide.currentTime = 0
      document.body.dataset.slide = JSON.stringify(way)
    }
    const observer = new MutationObserver(read)
    observer.observe(document.body, { childList: true, subtree: true })
  })

const slideOf = async (page: Page): Promise<number[][]> =>
  JSON.parse((await page.locator("body").getAttribute("data-slide")) ?? "[]")

for (const size of [phone, desktop]) {
  const isPhone = size === phone
  test(`every form and the history slide in from ${isPhone ? "the bottom of a phone" : "the right side of a wide window"}`, async ({
    page,
  }) => {
    test.slow()
    await page.setViewportSize(size)
    const faq = await newFaq()
    const person = await newPerson()
    await openAs(page, "chu", "/dashboard/faqs")
    for (const { path, item, name } of windows) {
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      await page.goto(`/dashboard/${path}`)
      const row = path === "faqs" ? `“${faq}”` : person
      const opener = item
        ? page.getByRole("button", { name: `Việc với ${row}` })
        : page.getByRole("button", { name })
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      await expect(opener).toBeEnabled()
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      await watchSlide(page)
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      await (item ? choose(page, row, item) : opener.click())
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      await expect(page.getByRole("dialog", { name })).toBeVisible()
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      const { left, top, right, bottom } = await edges(page, drawer(page))
      expect([right, bottom]).toEqual([size.width, size.height])
      expect(isPhone ? left : top).toBe(0)
      expect(isPhone ? top : left).toBeGreaterThan(90)
      // oxlint-disable-next-line no-await-in-loop -- one window after the other
      const [start = [], during = []] = await slideOf(page)
      const axis = isPhone ? 1 : 0
      const end = (isPhone ? top : left) ?? 0
      expect([start[1 - axis], during[1 - axis]]).toEqual([0, 0])
      expect(start[axis]).toBeGreaterThanOrEqual(
        isPhone ? size.height : size.width
      )
      expect(during[axis]).toBeLessThan(start[axis] ?? 0)
      expect(during[axis]).toBeGreaterThan(end)
    }
  })

  test(`a question with two answers stays in the middle at ${size.width} px, and nothing else answers it`, async ({
    page,
  }) => {
    test.slow()
    await page.setViewportSize(size)
    const faq = `“${await newFaq()}”`
    const hidden = await newFaq()
    await hideFaq(hidden)
    const person = await newPerson()
    const expectInTheMiddle = async () => {
      const box = page.getByRole("alertdialog")
      await expect(box).toBeVisible()
      const {
        left = 0,
        top = 0,
        right = 0,
        bottom = 0,
      } = await edges(page, box)
      expect(Math.abs(left + right - size.width)).toBeLessThanOrEqual(1)
      expect(Math.abs(top + bottom - size.height)).toBeLessThanOrEqual(1)
      expect(right - left).toBeLessThan(500)
      await page.mouse.click(5, 5)
      await atRest(page)
      await expect(box).toBeVisible()
      await expect(box.locator(":focus")).toHaveCount(1)
    }
    await openAs(page, "chu", "/dashboard/faqs")
    for (const [row, item] of [
      [faq, "Ẩn"],
      [`“${hidden}”`, "Hiện lại"],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await choose(page, row, item)
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await expectInTheMiddle()
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await page.getByRole("button", { name: "Hủy" }).click()
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await expect(page.getByRole("alertdialog")).toHaveCount(0)
    }
    await add(page).click()
    await question(page).fill("Half a question")
    await page.keyboard.press("Escape")
    await expectInTheMiddle()
    await ask(page).getByRole("button", { name: "Bỏ" }).click()
    await page.goto("/dashboard/accounts")
    for (const [item, done] of [
      ["Khóa", "Đã khóa"],
      ["Mở khóa", "Đang dùng"],
    ] as const) {
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await choose(page, person, item)
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await expectInTheMiddle()
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: item })
        .click()
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await expect(page.getByRole("alertdialog")).toHaveCount(0)
      // oxlint-disable-next-line no-await-in-loop -- one question after the other
      await expect(
        page.getByRole("row").filter({ hasText: person })
      ).toContainText(done)
    }
  })
}

for (const { name, path, start, leave, next } of [
  { name: "a form", path: "faqs", start: "Sửa", leave: "Hủy", next: "row" },
  {
    name: "the history",
    path: "faqs",
    start: "Lịch sử",
    leave: "Đóng",
    next: "row",
  },
  { name: "a question", path: "faqs", start: "Ẩn", leave: "Hủy", next: "row" },
  {
    name: "a person",
    path: "accounts",
    start: "Sửa",
    leave: "Hủy",
    next: "row",
  },
  { name: "a new form", path: "faqs", start: "", leave: "Hủy", next: "add" },
]) {
  test(`a click while ${name} goes away opens the next one, which gets the focus and gives it back`, async ({
    page,
  }) => {
    const make = () => (path === "faqs" ? newFaq() : newPerson())
    const first = await make()
    const second = await make()
    await page.setViewportSize(next === "add" ? phone : desktop)
    await openAs(page, "chu", `/dashboard/${path}`)
    const opener =
      next === "add"
        ? add(page)
        : page.getByRole("button", { name: second, exact: true })
    if (start) await choose(page, path === "faqs" ? `“${first}”` : first, start)
    else await opener.click()
    const open = page.locator(
      "[data-slot=drawer-popup], [data-slot=alert-dialog-content]"
    )
    await atRest(page)
    await open.getByRole("button", { name: leave }).click()
    await opener.click()
    await atRest(page)
    const field = drawer(page).getByRole("textbox").first()
    await expect(field).toHaveValue(next === "add" ? "" : second)
    await expect(field).toBeFocused()
    await expect(open).toHaveCount(1)
    await page.keyboard.press("Escape")
    await expect(open).toHaveCount(0)
    await expect(opener).toBeFocused()
  })
}

test("the button that opens an old version stays where it is at 320 px", async ({
  page,
}) => {
  const faq = await newFaq()
  await page.setViewportSize({ width: 320, height: 568 })
  await openAs(page, "lan", "/dashboard/faqs")
  await choose(page, `“${faq}”`, "Lịch sử")
  const entry = drawer(page).getByRole("listitem")
  const toggle = entry.getByRole("button", { expanded: false })
  await expect(toggle).toBeVisible()
  const beside = async (name: string) => {
    const { top = 0, right } = await edges(
      page,
      entry.getByRole("button", { name })
    )
    const words = await edges(page, entry.getByText("Tạo mới"))
    return { right, isBeside: top < (words.bottom ?? 0) }
  }
  const before = await beside("Xem")
  expect(before.isBeside).toBe(true)
  await toggle.click()
  expect(await beside("Thu gọn")).toEqual(before)
})

test("a question that sends cannot be closed, and shows its failure", async ({
  page,
}) => {
  const faq = await newFaq()
  await openAs(page, "lan", "/dashboard/faqs")
  await choose(page, `“${faq}”`, "Ẩn")
  const box = page.getByRole("alertdialog")
  const release = await holdRequests(page, /_serverFn/, "POST", "abort")
  await box.getByRole("button", { name: "Ẩn" }).click()
  await expect(box.getByRole("button", { name: "Hủy" })).toBeDisabled()
  await page.keyboard.press("Escape")
  await atRest(page)
  await expect(box).toBeVisible()
  release()
  await expect(box.getByRole("alert")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(box).toHaveCount(0)
})

test.describe("with a finger", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium moves a finger"
  )
  test.use({ hasTouch: true, isMobile: true, viewport: phone })

  test("a swipe closes a form without text", async ({ page }) => {
    await openNew(page)
    await expect(question(page)).toHaveCSS("font-size", "16px")
    await swipe(page, title(page), down)
    await expect(drawer(page)).toHaveCount(0)
  })

  test("a swipe on typed text puts the drawer back and asks", async ({
    page,
  }) => {
    await openNew(page)
    await question(page).fill("Half a question")
    const before = await edges(page, drawer(page))
    await swipe(page, title(page), down)
    await expect(ask(page)).toBeVisible()
    expect(await edges(page, drawer(page))).toEqual(before)
    await swipe(page, ask(page).getByRole("heading"), down)
    await page.touchscreen.tap(200, 20)
    await atRest(page)
    await expect(ask(page)).toBeVisible()
    await ask(page).getByRole("button", { name: "Gõ tiếp" }).tap()
    await expect(ask(page)).toHaveCount(0)
    await expect(question(page)).toHaveValue("Half a question")
    await page.touchscreen.tap(200, 20)
    await ask(page).getByRole("button", { name: "Bỏ" }).tap()
    await expect(drawer(page)).toHaveCount(0)
    await add(page).tap()
    await expect(question(page)).toHaveValue("")
  })

  test("while it sends, a swipe, a tap outside and Escape leave the drawer in its place and ask nothing", async ({
    page,
  }) => {
    await openNew(page)
    const release = await holdRequests(page, /_serverFn/, "POST", "abort")
    await question(page).fill("Half a question")
    await drawer(page).getByLabel("Câu trả lời").fill("An answer")
    const before = await edges(page, drawer(page))
    await button(page, "Thêm câu hỏi").tap()
    await expect(button(page, "Hủy")).toBeDisabled()
    const finger = await putFinger(page, title(page))
    for (const y of [30, 150, 300]) {
      // oxlint-disable-next-line no-await-in-loop -- a finger moves step by step
      await finger.move(0, y)
    }
    await expect
      .poll(async () => (await drawer(page).boundingBox())?.y ?? 0)
      .toBeGreaterThan((before.top ?? 0) + 100)
    await finger.lift()
    await expect.poll(() => edges(page, drawer(page))).toEqual(before)
    await page.touchscreen.tap(200, 20)
    await page.keyboard.press("Escape")
    expect(await edges(page, drawer(page))).toEqual(before)
    await expect(ask(page)).toHaveCount(0)
    release()
    await expect(drawer(page).getByRole("alert")).toBeVisible()
    await expect(question(page)).toHaveValue("Half a question")
  })

  test("a finger opens the form without its keyboard", async ({ page }) => {
    await openNew(page)
    await expect(drawer(page)).toBeFocused()
  })

  test("the menu goes away to its side, and nowhere else", async ({ page }) => {
    await openAs(page, "lan", "/dashboard/")
    await page.getByRole("button", { name: "Ẩn hoặc hiện menu" }).tap()
    const menu = page.getByRole("dialog", { name: "Menu chính" })
    const before = await edges(page, menu)
    expect(before).toEqual({ left: 0, top: 0, right: 288, bottom: 844 })
    const link = menu.getByRole("link", { name: "Tổng quan" })
    await swipe(page, link, { x: 0, y: 300 })
    expect(await edges(page, menu)).toEqual(before)
    await swipe(page, link, { x: -200, y: 0 })
    await expect(menu).toHaveCount(0)
    await expect(page).toHaveURL("/dashboard/")
  })
})

test.describe("Back on Android", () => {
  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Only Chromium has a CloseWatcher"
  )
  test.use({
    userAgent:
      "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36",
    viewport: phone,
  })

  test("asks once, and cannot close a drawer that sends", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "userAgentData", {
        get: () => undefined,
      })
      Object.defineProperty(navigator, "platform", {
        get: () => "Linux armv8l",
      })
      const watchers = new Set<EventTarget>()
      class Watcher extends EventTarget {
        constructor() {
          super()
          watchers.add(this)
        }
        destroy() {
          watchers.delete(this)
        }
      }
      Object.defineProperty(window, "CloseWatcher", { value: Watcher })
      addEventListener("test-back", (event) => {
        const cancelable = event instanceof CustomEvent && event.detail === true
        for (const watcher of watchers)
          watcher.dispatchEvent(new Event("cancel", { cancelable }))
        document.body.dataset.watchers = String(watchers.size)
      })
    })
    const back = (cancelable: boolean) =>
      page.evaluate((detail) => {
        dispatchEvent(new CustomEvent("test-back", { detail }))
        return document.body.dataset.watchers
      }, cancelable)
    await openNew(page)
    await question(page).fill("Half a question")
    await drawer(page).getByLabel("Câu trả lời").fill("An answer")
    await back(true)
    await ask(page).getByRole("button", { name: "Gõ tiếp" }).click()
    await expect(ask(page)).toHaveCount(0)

    const release = await holdRequests(page, /_serverFn/, "POST", "abort")
    await button(page, "Thêm câu hỏi").click()
    await expect(button(page, "Hủy")).toBeDisabled()
    expect(await back(true)).toBe("1")
    expect(await back(false)).toBe("1")
    await atRest(page)
    await expect(drawer(page)).toBeVisible()
    await expect(ask(page)).toHaveCount(0)
    release()
    await expect(drawer(page).getByRole("alert")).toBeVisible()
    await expect(question(page)).toHaveValue("Half a question")
  })
})

const showKeyboard = (page: Page, height: number) =>
  page.evaluate((left) => {
    const seen = window.visualViewport
    if (!seen) throw new Error("No visual viewport")
    Object.defineProperty(seen, "height", {
      get: () => left,
      configurable: true,
    })
    seen.dispatchEvent(new Event("resize"))
  }, height)

async function expectRoomFor(page: Page, field: Locator, height: number) {
  await field.focus()
  await showKeyboard(page, height)
  await expect
    .poll(async () => {
      const { top = 0, bottom = 0 } = await edges(page, field)
      const above = (await edges(page, title(page))).bottom ?? 0
      const below = (await edges(page, button(page, "Hủy"))).top ?? 0
      return top >= above && bottom <= Math.min(below, height)
    })
    .toBe(true)
}

test("the keyboard of a phone leaves the field in focus and the buttons in sight", async ({
  page,
}) => {
  await openNew(page, phone)
  await expectRoomFor(page, drawer(page).getByLabel("Câu trả lời"), 500)
  for (const name of ["Hủy", "Thêm câu hỏi"])
    // oxlint-disable-next-line no-await-in-loop -- one button after the other
    expect((await edges(page, button(page, name))).bottom).toBeLessThanOrEqual(
      500
    )
})

test("an ended session leaves room to type above the keyboard", async ({
  page,
  context,
}) => {
  await openNew(page, { width: 390, height: 664 })
  const answer = drawer(page).getByLabel("Câu trả lời")
  await question(page).fill("Half a question")
  await answer.fill("Half an answer")
  await showKeyboard(page, 360)
  await context.clearCookies()
  await button(page, "Thêm câu hỏi").click()
  const notice = drawer(page).getByRole("alert")
  await expect(notice).toContainText("Phiên đã kết thúc.")
  await expect(notice.getByRole("link")).toBeInViewport({ ratio: 1 })
  expect(
    (await edges(page, notice.getByRole("link"))).bottom
  ).toBeLessThanOrEqual((await edges(page, button(page, "Hủy"))).top ?? 0)
  await expectRoomFor(page, answer, 360)
})

for (const size of [sideways, { width: 640, height: 360 }]) {
  test(`the keyboard leaves room for a field at ${size.width} x ${size.height}`, async ({
    page,
  }) => {
    await openNew(page, size)
    await expectRoomFor(page, question(page), 200)
    const { top = 0, bottom = 0 } = await edges(page, body(page))
    expect(Math.min(bottom, 200) - top).toBeGreaterThanOrEqual(90)
  })

  test(`the title and the buttons stay at ${size.width} x ${size.height}`, async ({
    page,
  }) => {
    await openNew(page, size)
    await body(page).hover()
    await page.mouse.wheel(0, 4000)
    await expect
      .poll(() =>
        body(page).evaluate(
          (box) => box.scrollHeight - box.clientHeight - box.scrollTop
        )
      )
      .toBeLessThanOrEqual(1)
    await isReached(title(page))
    await isReached(button(page, "Thêm câu hỏi"))
  })
}

const isReached = (part: Locator) => expect(part).toBeInViewport({ ratio: 1 })

for (const size of [phone, desktop]) {
  test(`only the middle of a long form scrolls at ${size.width} px`, async ({
    page,
  }) => {
    await openNew(page, size)
    await question(page).fill("Half a question")
    await drawer(page)
      .getByLabel("Câu trả lời")
      .fill(Array.from({ length: 60 }, () => "One line.").join("\n"))
    await atRest(page)
    await title(page).hover()
    await body(page).evaluate((box) => {
      box.scrollTo(0, 0)
    })
    await question(page).hover()
    await page.mouse.wheel(0, 600)
    await expect
      .poll(() => body(page).evaluate(({ scrollTop }) => scrollTop))
      .toBeGreaterThan(300)
    await isReached(title(page))
    await isReached(button(page, "Hủy"))
    await isReached(button(page, "Thêm câu hỏi"))
  })

  test(`Tab goes through the form as it is read at ${size.width} px`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Safari leaves buttons out of Tab")
    await openNew(page, size)
    await expect(question(page)).toBeFocused()
    const order = [
      drawer(page).getByLabel("Câu trả lời"),
      button(page, "Hủy"),
      button(page, "Thêm câu hỏi"),
    ]
    const places: number[] = []
    for (const part of order) {
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      await page.keyboard.press("Tab")
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      await expect(part).toBeFocused()
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      const { left = 0, top = 0 } = await edges(page, part)
      places.push(top * size.width + left)
    }
    expect(places).toEqual(places.toSorted((one, other) => one - other))
    for (const key of ["Tab", "Tab", "Shift+Tab", "Shift+Tab", "Shift+Tab"]) {
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      await page.keyboard.press(key)
      // oxlint-disable-next-line no-await-in-loop -- one key after the other
      await expect(
        page.locator("body > [data-base-ui-portal] :focus")
      ).toHaveCount(1)
    }
    await page.keyboard.press("Escape")
    await expect(drawer(page)).toHaveCount(0)
    await expect(add(page)).toBeFocused()
  })
}

test("on a very low screen with large text the wheel reaches the save button", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium sets large text")
  await setLargeText(page)
  await openNew(page, { width: 320, height: 256 })
  const save = button(page, "Thêm câu hỏi")
  await expect(save).not.toBeInViewport()
  await page.mouse.move(160, 180)
  await page.mouse.wheel(0, 4000)
  await expect(save).toBeInViewport({ ratio: 1 })
})

test("a window that turns keeps the form, its text and the focus", async ({
  page,
}) => {
  await openNew(page, desktop)
  const answer = drawer(page).getByLabel("Câu trả lời")
  await answer.fill("Half an answer")
  for (const size of [phone, { width: 844, height: 390 }, phone]) {
    // oxlint-disable-next-line no-await-in-loop -- one window
    await page.setViewportSize(size)
    // oxlint-disable-next-line no-await-in-loop -- one window
    await expect
      .poll(async () => {
        const { left, top, right, bottom } = await edges(page, drawer(page))
        return [size.width < 768 ? left : top, right, bottom]
      })
      .toEqual([0, size.width, size.height])
    // oxlint-disable-next-line no-await-in-loop -- one window
    await expect(answer).toHaveValue("Half an answer")
    // oxlint-disable-next-line no-await-in-loop -- one window
    await expect(answer).toBeFocused()
  }
})

test("a mouse that selects the text does not move the drawer", async ({
  page,
}) => {
  await openNew(page, desktop)
  const before = await edges(page, drawer(page))
  const { left = 0, top = 0 } = await edges(page, title(page))
  await page.mouse.move(left + 1, top + 12)
  await page.mouse.down()
  await page.mouse.move(left + 250, top + 12, { steps: 8 })
  expect(await edges(page, drawer(page))).toEqual(before)
  await page.mouse.up()
  expect(await page.evaluate(() => getSelection()?.toString())).toContain(
    "Thêm câu"
  )
  await expect(drawer(page)).toBeVisible()
})

test("who wants less motion sees the drawer in its place at once", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize(phone)
  await openAs(page, "lan", "/dashboard/faqs")
  await page.evaluate(() => {
    document.addEventListener("transitionrun", ({ target, propertyName }) => {
      const isDrawer =
        target instanceof Element && target.matches("[data-slot=drawer-popup]")
      if (isDrawer) document.body.dataset.changed = propertyName
      if (isDrawer && propertyName === "transform")
        document.body.dataset.moved = propertyName
    })
  })
  await add(page).click()
  await expect(drawer(page)).toBeVisible()
  await atRest(page)
  await page.keyboard.press("Escape")
  await expect(drawer(page)).toHaveCount(0)
  await expect(page.locator("body")).toHaveAttribute("data-changed", "opacity")
  await expect(page.locator("body")).not.toHaveAttribute("data-moved")
})
