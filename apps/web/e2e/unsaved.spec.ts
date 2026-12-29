import { expect, test } from "@playwright/test"
import type { BrowserContext, Page } from "@playwright/test"

import { newFaq } from "./helpers/faqs"
import { holdRequests } from "./helpers/hold-requests"
import { newPerson } from "./helpers/people"
import {
  accountMenu,
  openAs,
  signIn,
  signOut,
  withMenu,
} from "./helpers/sign-in"

const path = "/dashboard/faqs"

async function open(page: Page, question: string, item: string) {
  await page.getByRole("button", { name: `Việc với “${question}”` }).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}

const edit = (page: Page) => page.getByRole("dialog", { name: "Sửa câu hỏi" })
const answer = (page: Page) => edit(page).getByLabel("Câu trả lời")
const ask = (page: Page) => page.getByRole("alertdialog")
const save = (page: Page) => edit(page).getByRole("button", { name: "Lưu" })
const ended = (page: Page) =>
  edit(page).getByRole("alert").filter({ hasText: "Phiên đã kết thúc" })

async function type(page: Page, question: string) {
  await open(page, question, "Sửa")
  await answer(page).fill("Five days.")
}

const goBack = (page: Page) =>
  page.evaluate(() => {
    history.back()
  })

const goBackAndReturn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        let moves = 0
        addEventListener("popstate", () => {
          moves += 1
          if (moves === 2) resolve()
        })
        history.back()
      })
  )

const expectSignedIn = (page: Page, name?: string) =>
  withMenu(page, () =>
    expect(accountMenu(page, name ? new RegExp(name) : undefined)).toBeEnabled()
  )

const keepTyping = (page: Page) =>
  ask(page).getByRole("button", { name: "Gõ tiếp" }).click()

const lookAgain = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))

async function openFromOverview(page: Page) {
  await openAs(page, "lan", "/dashboard/")
  await page
    .getByRole("main")
    .getByRole("link", { name: "Câu hỏi thường gặp" })
    .click()
  await expect(page).toHaveURL(path)
}

function recordDialogs(page: Page, action: "accept" | "dismiss") {
  const types: string[] = []
  page.on("dialog", (dialog) => {
    types.push(dialog.type())
    void dialog[action]()
  })
  return types
}

for (const width of [390, 1280]) {
  test(`Back asks before it leaves typed text, at ${width} px`, async ({
    page,
  }) => {
    const question = await newFaq()
    await page.setViewportSize({ width, height: 844 })
    await openFromOverview(page)
    await type(page, question)
    await goBack(page)
    await expect(ask(page)).toContainText("Bỏ phần đang gõ?")
    await expect(page).toHaveURL(path)
    await keepTyping(page)
    await expect(answer(page)).toHaveValue("Five days.")
    await goBack(page)
    await ask(page).getByRole("button", { name: "Bỏ" }).click()
    await expect(edit(page)).toBeHidden()
    await expect(page).toHaveURL(path)

    await open(page, question, "Sửa")
    await expect(answer(page)).toHaveValue("Three days.")
    await goBack(page)
    await expect(page).toHaveURL("/dashboard/")
    await expect(ask(page)).toBeHidden()
  })
}

test("Back asks after the skip link too, and the address stays", async ({
  page,
}) => {
  const question = await newFaq()
  await openFromOverview(page)
  const entries = await page.evaluate(() => history.length)
  const skip = page.getByRole("link", { name: "Chuyển tới nội dung" })
  await skip.focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("main")).toBeFocused()
  expect(await page.evaluate(() => history.length)).toBe(entries)
  await type(page, question)
  await goBack(page)
  await keepTyping(page)
  await expect(page).toHaveURL(path)
  await expect(answer(page)).toHaveValue("Five days.")
})

test("Forward asks too", async ({ page }) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  await withMenu(page, () =>
    page.getByRole("navigation").getByRole("link", { name: "Mật khẩu" }).click()
  )
  await expect(page).toHaveURL("/dashboard/password")
  await goBack(page)
  await type(page, question)
  await page.evaluate(() => {
    history.forward()
  })
  await keepTyping(page)
  await expect(page).toHaveURL(path)
  await expect(answer(page)).toHaveValue("Five days.")
})

test("Back does nothing while a save is on its way", async ({ page }) => {
  const question = await newFaq()
  await openFromOverview(page)
  await type(page, question)
  const release = await holdRequests(page, /_serverFn/, "POST")
  await save(page).click()
  await expect(save(page)).toBeDisabled()
  await goBackAndReturn(page)
  await expect(page).toHaveURL(path)
  await expect(ask(page)).toBeHidden()
  await expect(answer(page)).toHaveValue("Five days.")
  release()
  await expect(edit(page)).toBeHidden()
  await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()
})

test("the browser asks before typed text goes with the page", async ({
  page,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  const asked = recordDialogs(page, "dismiss")
  await type(page, question)
  await page.evaluate(() => {
    setTimeout(() => {
      location.reload()
    })
  })
  await expect.poll(() => asked).toEqual(["beforeunload"])
  await expect(answer(page)).toHaveValue("Five days.")
  await page.close({ runBeforeUnload: true })
  await expect.poll(() => asked).toEqual(["beforeunload", "beforeunload"])
  await expect(answer(page)).toHaveValue("Five days.")

  await page.keyboard.press("Escape")
  await ask(page).getByRole("button", { name: "Bỏ" }).click()
  await open(page, question, "Sửa")
  await page.reload()
  await expect(edit(page)).toBeHidden()
  expect(asked).toHaveLength(2)
})

test("typed text outlives an ended session and is saved after the sign-in", async ({
  page,
  context,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  await type(page, question)
  await context.clearCookies()
  await save(page).click()
  await expect(ended(page)).toBeVisible()
  await expect(edit(page).getByRole("alert")).toHaveCount(1)
  await expect(page).toHaveURL(path)
  await expect(answer(page)).toHaveValue("Five days.")

  const hold = await holdRequests(page, /_serverFn/, "POST")
  await save(page).click()
  await expect(ended(page)).toBeHidden()
  hold()
  await expect(ended(page)).toBeVisible()

  const opened = context.waitForEvent("page")
  await ended(page).getByRole("link").click()
  const other = await opened
  await signIn(other, "lan")
  await expectSignedIn(other)
  await save(page).click()
  await expect(edit(page)).toBeHidden()
  await open(page, question, "Sửa")
  await expect(answer(page)).toHaveValue("Five days.")
})

for (const { name, act } of [
  { name: "the page reads again", act: lookAgain },
  {
    name: "Back is pressed",
    act: async (page: Page) => {
      await goBackAndReturn(page)
      await keepTyping(page)
    },
  },
]) {
  test(`typed text outlives a session that ends before ${name}`, async ({
    page,
    context,
  }) => {
    const question = await newFaq()
    await page.clock.install()
    await openFromOverview(page)
    await type(page, question)
    await context.clearCookies()
    await page.clock.fastForward(31_000)
    await act(page)
    await lookAgain(page)
    await expect(
      page.getByText("Phiên đã kết thúc", { exact: false })
    ).toBeVisible()
    await expect(page).toHaveURL(path)
    await expect(answer(page)).toHaveValue("Five days.")
  })
}

test("typed text outlives Back without a connection", async ({ page }) => {
  const question = await newFaq()
  await page.clock.install()
  await openFromOverview(page)
  await type(page, question)
  await page.clock.fastForward(31_000)
  const failed: string[] = []
  await page.route(/_serverFn/, (route) => {
    failed.push(route.request().url())
    return route.abort()
  })
  await goBackAndReturn(page)
  await expect(ask(page)).toBeVisible()
  await lookAgain(page)
  await expect.poll(() => failed.length).toBeGreaterThan(0)
  await keepTyping(page)
  await expect(answer(page)).toHaveValue("Five days.")
})

test("an ended session leads to the sign-in when nothing was typed", async ({
  page,
  context,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  await open(page, question, "Ẩn")
  await context.clearCookies()
  await page
    .getByRole("alertdialog")
    .getByRole("button", { name: "Ẩn", exact: true })
    .click()
  await expect(page).toHaveURL(/\/login\?/)
  await expect(page.getByText("Phiên đã kết thúc")).toBeVisible()
})

async function replacePerson(context: BrowserContext, name: string) {
  const other = await context.newPage()
  await other.goto("/dashboard/")
  await withMenu(other, () => signOut(other))
  await expect(other).toHaveURL("/login")
  await expect(other.getByRole("button", { name: "Đăng nhập" })).toBeEnabled()
  await other.goto("/login?redirect=/dashboard/")
  await signIn(other, name)
  await expectSignedIn(other, name)
}

for (const { name, act } of [
  { name: "a save", act: (page: Page) => save(page).click() },
  { name: "a look at the page", act: lookAgain },
]) {
  test(`after another person signed in, ${name} loads the page for them and saves nothing`, async ({
    page,
    context,
  }) => {
    const question = await newFaq()
    const next = await newPerson()
    await openAs(page, "lan", path)
    const asked = recordDialogs(page, "accept")
    await type(page, question)
    await replacePerson(context, next)
    await act(page)
    await expect(edit(page)).toBeHidden()
    await expectSignedIn(page, next)
    expect(asked).toEqual([])
    await open(page, question, "Lịch sử")
    await expect(page.getByRole("dialog").getByRole("listitem")).toHaveCount(1)
  })
}

const loseAnswers = (page: Page) =>
  page.route(/_serverFn/, async (route) => {
    if (route.request().method() === "POST") {
      await route.fetch()
      await route.abort()
    } else {
      await route.continue()
    }
  })

test("a save without an answer is not called unsaved", async ({ page }) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  await type(page, question)
  await page.keyboard.press("Escape")
  await expect(ask(page)).toContainText("chưa được lưu và sẽ mất")
  await keepTyping(page)

  await loseAnswers(page)
  await save(page).click()
  const alert = edit(page).getByRole("alert")
  await expect(alert).toContainText("mở Lịch sử của câu hỏi này")
  await edit(page).getByRole("button", { name: "Hủy" }).click()
  await expect(ask(page)).toContainText("có thể chưa được lưu")
  await keepTyping(page)

  await page.unroute(/_serverFn/)
  await save(page).click()
  await expect(alert).toContainText("Người khác vừa sửa mục này.")
  await expect(alert).toContainText("có thể là lần lưu vừa rồi của chính bạn")
  await edit(page).getByRole("button", { name: "Hủy" }).click()
  await expect(ask(page)).toContainText("có thể chưa được lưu")
  await ask(page).getByRole("button", { name: "Bỏ" }).click()

  await open(page, question, "Sửa")
  await expect(answer(page)).toHaveValue("Five days.")
})

test("an account without an answer is not called unsaved either", async ({
  page,
}) => {
  const name = await newPerson()
  await openAs(page, "chu", "/dashboard/accounts")
  await page.getByRole("button", { name: `Việc với ${name}` }).click()
  await page.getByRole("menuitem", { name: "Sửa", exact: true }).click()
  const dialog = page.getByRole("dialog", { name })
  await dialog.getByLabel("Tên").fill(`${name}-new`)
  await loseAnswers(page)
  await dialog.getByRole("button", { name: "Lưu" }).click()
  await expect(dialog.getByRole("alert")).toContainText("xem lại danh sách")
  await page.keyboard.press("Escape")
  await expect(ask(page)).toContainText("có thể chưa được lưu")
  await ask(page).getByRole("button", { name: "Bỏ" }).click()
  await expect(
    page.getByRole("button", { name: `Việc với ${name}-new` })
  ).toBeVisible()
})
