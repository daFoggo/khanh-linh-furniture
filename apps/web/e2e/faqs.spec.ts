import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { answerFaq, hideFaq, newFaq } from "./helpers/faqs"
import { newPerson } from "./helpers/people"
import { openAs } from "./helpers/sign-in"

const path = "/dashboard/faqs"

const row = (page: Page, question: string) =>
  page.getByRole("row").filter({ hasText: question })

const menuOf = (page: Page, question: string) =>
  page.getByRole("button", { name: `Việc với “${question}”` })

const choose = async (page: Page, question: string, item: string) => {
  await menuOf(page, question).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}

async function act(page: Page, question: string, item: string) {
  await choose(page, question, item)
  const role = /^(Ẩn|Hiện lại)$/.test(item) ? "alertdialog" : "dialog"
  const dialog = page.getByRole(role).filter({ hasText: item })
  await expect(dialog).toBeVisible()
  return dialog
}

const openDialog = (page: Page) =>
  page.locator("[data-slot=drawer-popup], [data-slot=alert-dialog-content]")

const versions = (page: Page) => openDialog(page).getByRole("listitem")

test("on a phone the status stands under the question", async ({ page }) => {
  const question = await newFaq()
  await hideFaq(question)
  await page.setViewportSize({ width: 390, height: 844 })
  await openAs(page, "lan", path)
  const status = page
    .getByRole("rowheader")
    .filter({ hasText: question })
    .getByText("Đang ẩn", { exact: true })
  await expect(status).toBeVisible()
})

test("a staff member adds a question, and a wrong mark is refused at the field", async ({
  page,
}) => {
  const old = await newFaq()
  await openAs(page, "lan", "/dashboard/")
  await page.getByRole("link", { name: "Câu hỏi thường gặp" }).first().click()
  await expect(page).toHaveURL(path)
  const question = `${old} New`
  const add = page.getByRole("button", { name: "Thêm câu hỏi" })
  await add.click()
  const dialog = page.getByRole("dialog", { name: "Thêm câu hỏi", exact: true })
  await dialog.getByLabel("Câu hỏi").fill(question)
  const answer = dialog.getByLabel("Câu trả lời")
  await answer.fill("Pay {cọc} first.\n\nThe rest later.")
  const save = dialog.getByRole("button", { name: "Thêm câu hỏi" })
  await save.click()
  await expect(answer).toBeFocused()
  await expect(answer).toHaveAccessibleDescription(/\{coc\}.*\{tra\}/)
  await expect(answer).toHaveAttribute("aria-invalid", "true")
  await answer.fill("Pay {coc} first.\n\nThe rest later.")
  await save.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText("Đã thêm câu hỏi")).toBeVisible()
  await expect(add).toBeFocused()
  await expect(row(page, question)).toContainText("Đang hiện")

  const edit = await act(page, question, "Sửa")
  await expect(edit.getByLabel("Câu trả lời")).toHaveValue(
    "Pay {coc} first.\n\nThe rest later."
  )
  await edit.getByLabel("Câu hỏi").fill(`${question} Again`)
  await edit.getByRole("button", { name: "Lưu" }).click()
  await expect(row(page, `${question} Again`)).toBeVisible()
})

const lit = (page: Page, question: string) =>
  row(page, question).evaluate(
    (node) =>
      getComputedStyle(node, "::before").backgroundColor !== "rgba(0, 0, 0, 0)"
  )

test("a row opens its question with the mouse and the keyboard, and takes the focus back", async ({
  page,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  const open = page.getByRole("button", { name: question, exact: true })
  await expect(open).toBeEnabled()
  const dialog = page.getByRole("dialog", { name: "Sửa câu hỏi" })
  await row(page, question).getByText("Đang hiện").last().click({ force: true })
  await expect(dialog.getByLabel("Câu hỏi")).toHaveValue(question)
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()

  await page.mouse.move(0, 0)
  await page.keyboard.press("Tab")
  await expect(menuOf(page, question)).toBeFocused()
  await expect.poll(() => lit(page, question)).toBe(true)
  await page.keyboard.press("Shift+Tab")
  await expect(open).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(dialog).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
  await expect(open).toBeFocused()

  await menuOf(page, question).click()
  await expect(page.getByRole("menu")).toBeVisible()
  await expect(dialog).toBeHidden()
})

test("a question is hidden and comes back", async ({ page }) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  const hide = await act(page, question, "Ẩn")
  await hide.getByRole("button", { name: "Ẩn" }).click()
  await expect(row(page, question)).toContainText("Đang ẩn")
  await page.reload()
  await expect(row(page, question)).toContainText("Đang ẩn")
  const show = await act(page, question, "Hiện lại")
  await show.getByRole("button", { name: "Hiện lại" }).click()
  await expect(row(page, question)).toContainText("Đang hiện")
})

test("a question moves with the keyboard, which stays on it", async ({
  page,
}) => {
  const above = await newFaq()
  const below = await newFaq()
  await openAs(page, "lan", path)
  const place = async (question: string) =>
    (await page.getByRole("rowheader").allInnerTexts()).findIndex((text) =>
      text.includes(question)
    )
  const move = async (item: string, isDone: () => Promise<boolean>) => {
    await expect(async () => {
      if (await isDone()) return
      await menuOf(page, below).focus()
      await page.keyboard.press("Enter")
      await page.getByRole("menuitem", { name: item, exact: true }).focus()
      await page.keyboard.press("Enter")
      await expect(page.getByRole("menu")).toBeHidden()
      await expect(menuOf(page, below)).toBeFocused()
      expect(await isDone()).toBe(true)
    }).toPass({ timeout: 15_000 })
  }
  expect(await place(above)).toBeLessThan(await place(below))
  await move("Lên", async () => (await place(below)) < (await place(above)))
  await expect(page.getByRole("status")).toContainText(below)
  await expect(menuOf(page, below)).toBeFocused()
  await page.reload()
  expect(await place(below)).toBeLessThan(await place(above))
  await expect(menuOf(page, below)).toBeEnabled()
  await move("Xuống", async () => (await place(below)) > (await place(above)))
})

test("a save on an old version keeps the text and shows the new one", async ({
  page,
}) => {
  const question = await newFaq("Three days.")
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Sửa")
  await dialog.getByLabel("Câu trả lời").fill("Five days.")
  await answerFaq(question, "Four days.")
  const save = dialog.getByRole("button", { name: "Lưu" })
  await save.click()
  await expect(dialog.getByRole("alert")).toContainText(
    "Người khác vừa sửa mục này."
  )
  await expect(dialog.getByRole("alert")).toHaveCSS(
    "background-color",
    "rgba(0, 0, 0, 0)"
  )
  await expect(dialog.getByRole("alert")).toHaveCSS("padding-left", "0px")
  await expect(dialog.getByRole("alert")).toHaveCSS("border-left-width", "0px")
  await expect(dialog.getByLabel("Câu trả lời")).toHaveValue("Five days.")
  await save.click()
  await expect(dialog.getByRole("alert")).toBeVisible()

  await dialog.getByRole("button", { name: "Xem bản mới" }).click()
  const newer = dialog.getByRole("region", { name: "Bản mới" })
  await expect(newer).toBeFocused()
  await expect(newer).toContainText("Four days.")
  await expect(dialog.getByLabel("Câu trả lời")).toHaveValue("Five days.")
  await expect(dialog.getByRole("alert")).toBeHidden()
  await save.click()
  await expect(dialog).toBeHidden()

  await act(page, question, "Lịch sử")
  await expect(versions(page)).toHaveCount(3)
  await versions(page).nth(1).getByRole("button", { name: "Xem" }).click()
  await expect(versions(page).nth(1)).toContainText("Four days.")
})

test("the history says who did what, and a restore can be undone", async ({
  page,
  browser,
}) => {
  const question = await newFaq("Three days.")
  const name = await newPerson()
  await openAs(page, name, path)
  const edit = await act(page, question, "Sửa")
  await edit.getByLabel("Câu trả lời").fill("Five days.")
  await edit.getByRole("button", { name: "Lưu" }).click()
  await expect(edit).toBeHidden()

  const owner = await (await browser.newContext()).newPage()
  await openAs(owner, "chu", "/dashboard/accounts")
  await owner.getByRole("button", { name: `Việc với ${name}` }).click()
  await owner.getByRole("menuitem", { name: "Khóa", exact: true }).click()
  await openDialog(owner).getByRole("button", { name: "Khóa" }).click()
  await expect(openDialog(owner)).toBeHidden()

  await owner.goto(path)
  await expect(menuOf(owner, question)).toBeEnabled()
  await act(owner, question, "Lịch sử")
  await expect(versions(owner)).toHaveCount(2)
  await expect(versions(owner).first()).toContainText("Sửa")
  await expect(versions(owner).first()).toContainText(name)
  await expect(versions(owner).first()).toContainText("Bản hiện tại")
  await expect(versions(owner).last()).toContainText("Tạo mới")
  await expect(versions(owner).last()).toContainText("Hệ thống")
  await versions(owner).first().getByRole("button", { name: "Xem" }).click()
  await expect(versions(owner).first()).toContainText("Five days.")
  await expect(owner.getByRole("button", { name: "Khôi phục" })).toHaveCount(0)

  const restore = async (at: number, answer: string) => {
    await versions(owner).nth(at).getByRole("button", { name: "Xem" }).click()
    await expect(versions(owner).nth(at)).toContainText(answer)
    await owner.getByRole("button", { name: "Khôi phục" }).click()
    await expect(openDialog(owner)).toBeHidden()
    const dialog = await act(owner, question, "Sửa")
    await expect(dialog.getByLabel("Câu trả lời")).toHaveValue(answer)
    await owner.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await act(owner, question, "Lịch sử")
    await expect(versions(owner).first()).toContainText("Khôi phục")
  }
  await restore(1, "Three days.")
  await restore(1, "Five days.")
  await expect(versions(owner)).toHaveCount(4)
})

test("a history that does not load says so and can be tried again", async ({
  page,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  await page.route(/_serverFn/, (route) => route.abort())
  const dialog = await act(page, question, "Lịch sử")
  await expect(dialog.getByRole("alert")).toBeVisible({ timeout: 20_000 })
  await page.unroute(/_serverFn/)
  await dialog.getByRole("button", { name: "Thử lại" }).click()
  await expect(versions(page)).toHaveCount(1)

  await answerFaq(question, "Four days.")
  await page.reload()
  await act(page, question, "Lịch sử")
  await expect(versions(page)).toHaveCount(2)
  await page.route(/_serverFn/, (route) => route.abort())
  const old = versions(page).last()
  await old.getByRole("button", { name: "Xem" }).click()
  await expect(old.getByRole("alert")).toContainText(
    "Không đọc được bản này.",
    { timeout: 20_000 }
  )
  await expect(page.getByRole("button", { name: "Khôi phục" })).toHaveCount(0)
  await page.unroute(/_serverFn/)
  await old.getByRole("button", { name: "Thử lại" }).click()
  await expect(old).toContainText("Three days.")
})

const failWrites = (page: Page) =>
  page.route(/_serverFn/, (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue()
  )

const long = (line: string) => Array.from({ length: 40 }, () => line).join("\n")

test("what was typed is not thrown away by one key or one click", async ({
  page,
}) => {
  const question = await newFaq("Three days.")
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Sửa")
  const answer = dialog.getByLabel("Câu trả lời")
  await answer.fill("Five days.")
  const ask = page.getByRole("alertdialog")
  await page.keyboard.press("Escape")
  await expect(ask).toBeVisible()
  await ask.getByRole("button", { name: "Gõ tiếp" }).click()
  await expect(ask).toBeHidden()
  await expect(answer).toHaveValue("Five days.")
  await page.mouse.click(5, 5)
  await expect(ask).toBeVisible()
  await ask.getByRole("button", { name: "Bỏ" }).click()
  await expect(dialog).toBeHidden()
  await expect(menuOf(page, question)).toBeFocused()

  await act(page, question, "Sửa")
  await expect(answer).toHaveValue("Three days.")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})

test("a failure shows where the person looks", async ({ page }) => {
  const question = await newFaq(long("Three days."))
  await answerFaq(question, long("Four days."))
  await page.setViewportSize({ width: 1280, height: 500 })
  await openAs(page, "lan", path)
  await failWrites(page)
  await choose(page, question, "Lên")
  const alert = page.getByRole("alert")
  await expect(alert).toContainText("có thể thứ tự đã đổi")
  await expect(alert).toBeInViewport()

  await act(page, question, "Lịch sử")
  await versions(page).last().getByRole("button", { name: "Xem" }).click()
  await page.getByRole("button", { name: "Khôi phục" }).click()
  await expect(versions(page).last().getByRole("alert")).toBeInViewport()
  await versions(page).first().getByRole("button", { name: "Xem" }).click()
  await expect(versions(page).first()).toContainText("Four days.")
  await expect(page.getByRole("alert")).toHaveCount(0)
})

const isUncovered = (locator: Locator) =>
  locator.evaluate((element) => {
    const { left, top, bottom } = element.getBoundingClientRect()
    return [top + 2, bottom - 2].every((y) =>
      element.contains(document.elementFromPoint(left + 20, y))
    )
  })

test("on a phone no failure hides behind the buttons of a long dialog", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 700 },
    hasTouch: true,
    isMobile: true,
  })
  const page = await context.newPage()
  const question = await newFaq(long("Three days."))
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Sửa")
  const save = dialog.getByRole("button", { name: "Lưu" })
  await dialog.getByLabel("Câu hỏi").fill(`${question} Now?`)
  await answerFaq(question, long("Four days."))
  await save.click()
  const alert = dialog.getByRole("alert")
  await expect(alert).toContainText("Người khác vừa sửa mục này.")
  await expect.poll(() => isUncovered(alert)).toBe(true)

  await dialog.getByRole("button", { name: "Xem bản mới" }).click()
  await expect(dialog.getByRole("region", { name: "Bản mới" })).toBeFocused()
  await expect(save).toBeInViewport()

  await failWrites(page)
  await save.click()
  await expect(alert).toContainText("có thể thay đổi đã được lưu")
  await expect.poll(() => isUncovered(alert)).toBe(true)
  await context.close()
})

test("the buttons of a long dialog stay in sight, and a long word stays inside", async ({
  page,
}) => {
  const word = `${await newFaq(long("Three days."))}${"w".repeat(100)}`
  const question = word.slice(0, word.indexOf("?") + 1)
  await page.setViewportSize({ width: 1280, height: 600 })
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Sửa")
  await expect(dialog.getByRole("button", { name: "Lưu" })).toBeInViewport()
  await dialog.getByLabel("Câu hỏi").fill(word)
  await dialog.getByRole("button", { name: "Lưu" }).click()
  await expect(dialog).toBeHidden()
  await act(page, word, "Ẩn")
  expect(
    await openDialog(page).evaluate((box) => box.scrollWidth - box.clientWidth)
  ).toBe(0)
})

test("the new version says that it was hidden, and that it could not be read", async ({
  page,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Sửa")
  await dialog.getByLabel("Câu trả lời").fill("Five days.")
  await hideFaq(question)
  await page.route(/_serverFn/, (route) =>
    route.request().method() === "GET" ? route.abort() : route.continue()
  )
  await dialog.getByRole("button", { name: "Lưu" }).click()
  const alert = dialog.getByRole("alert")
  const show = dialog.getByRole("button", { name: "Xem bản mới" })
  await show.click()
  await expect(alert).toContainText("Chưa đọc được bản mới.", {
    timeout: 20_000,
  })
  await page.unroute(/_serverFn/)
  await show.click()
  await expect(dialog.getByRole("region", { name: "Bản mới" })).toContainText(
    "Đang ẩn"
  )
})

test("a restored question that is hidden says that it still is", async ({
  page,
}) => {
  const question = await newFaq()
  await hideFaq(question)
  await openAs(page, "lan", path)
  await act(page, question, "Lịch sử")
  await versions(page).last().getByRole("button", { name: "Xem" }).click()
  await page.getByRole("button", { name: "Khôi phục" }).click()
  await expect(page.getByText("Mục này vẫn đang ẩn.")).toBeVisible()
  await expect(row(page, question)).toContainText("Đang ẩn")
})
