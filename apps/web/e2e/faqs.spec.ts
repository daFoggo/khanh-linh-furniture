import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { answerFaq, hideFaq, newFaq } from "./helpers/faqs"
import { newPerson } from "./helpers/people"
import { openAs } from "./helpers/sign-in"

const path = "/dashboard/faqs"

const row = (page: Page, question: string) =>
  page.getByRole("row").filter({ hasText: question })

const menuOf = (page: Page, question: string) =>
  page.getByRole("button", { name: `Actions for “${question}”` })

const choose = async (page: Page, question: string, item: string) => {
  await menuOf(page, question).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}

async function act(page: Page, question: string, item: string) {
  await choose(page, question, item)
  const dialog = page.getByRole("dialog").filter({ hasText: item })
  await expect(dialog).toBeVisible()
  return dialog
}

const openDialog = (page: Page) => page.locator("[data-slot=dialog-content]")

const versions = (page: Page) => openDialog(page).getByRole("listitem")

test("on a phone the status stands under the question", async ({ page }) => {
  const question = await newFaq()
  await hideFaq(question)
  await page.setViewportSize({ width: 390, height: 844 })
  await openAs(page, "lan", path)
  const status = page
    .getByRole("rowheader")
    .filter({ hasText: question })
    .getByText("Hidden", { exact: true })
  await expect(status).toBeVisible()
})

test("a staff member adds a question, and a wrong mark is refused at the field", async ({
  page,
}) => {
  const old = await newFaq()
  await openAs(page, "lan", "/dashboard/")
  await page.getByRole("link", { name: "Questions" }).first().click()
  await expect(page).toHaveURL(path)
  const question = `${old} New`
  const add = page.getByRole("button", { name: "Add question" })
  await add.click()
  const dialog = page.getByRole("dialog", { name: "Add question" })
  await dialog.getByLabel("Question").fill(question)
  const answer = dialog.getByLabel("Answer")
  await answer.fill("Pay {cọc} first.\n\nThe rest later.")
  const save = dialog.getByRole("button", { name: "Add question" })
  await save.click()
  await expect(answer).toBeFocused()
  await expect(answer).toHaveAccessibleDescription(/\{coc\}.*\{tra\}/)
  await expect(answer).toHaveAttribute("aria-invalid", "true")
  await answer.fill("Pay {coc} first.\n\nThe rest later.")
  await save.click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText("Question added")).toBeVisible()
  await expect(add).toBeFocused()
  await expect(row(page, question)).toContainText("Shown")

  const edit = await act(page, question, "Edit")
  await expect(edit.getByLabel("Answer")).toHaveValue(
    "Pay {coc} first.\n\nThe rest later."
  )
  await edit.getByLabel("Question").fill(`${question} Again`)
  await edit.getByRole("button", { name: "Save" }).click()
  await expect(row(page, `${question} Again`)).toBeVisible()
})

test("a question is hidden and comes back", async ({ page }) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  const hide = await act(page, question, "Hide")
  await hide.getByRole("button", { name: "Hide" }).click()
  await expect(row(page, question)).toContainText("Hidden")
  await page.reload()
  await expect(row(page, question)).toContainText("Hidden")
  const show = await act(page, question, "Show again")
  await show.getByRole("button", { name: "Show again" }).click()
  await expect(row(page, question)).toContainText("Shown")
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
  await move("Move up", async () => (await place(below)) < (await place(above)))
  await expect(page.getByRole("status")).toContainText(below)
  await expect(menuOf(page, below)).toBeFocused()
  await page.reload()
  expect(await place(below)).toBeLessThan(await place(above))
  await expect(menuOf(page, below)).toBeEnabled()
  await move(
    "Move down",
    async () => (await place(below)) > (await place(above))
  )
})

test("a save on an old version keeps the text and shows the new one", async ({
  page,
}) => {
  const question = await newFaq("Three days.")
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Edit")
  await dialog.getByLabel("Answer").fill("Five days.")
  await answerFaq(question, "Four days.")
  const save = dialog.getByRole("button", { name: "Save" })
  await save.click()
  await expect(dialog.getByRole("alert")).toContainText(
    "Someone else has just changed this."
  )
  await expect(dialog.getByLabel("Answer")).toHaveValue("Five days.")
  await save.click()
  await expect(dialog.getByRole("alert")).toBeVisible()

  await dialog.getByRole("button", { name: "Show the new version" }).click()
  const newer = dialog.getByRole("region", { name: "The new version" })
  await expect(newer).toBeFocused()
  await expect(newer).toContainText("Four days.")
  await expect(dialog.getByLabel("Answer")).toHaveValue("Five days.")
  await expect(dialog.getByRole("alert")).toBeHidden()
  await save.click()
  await expect(dialog).toBeHidden()

  await act(page, question, "History")
  await expect(versions(page)).toHaveCount(3)
  await versions(page).nth(1).getByRole("button", { name: "View" }).click()
  await expect(versions(page).nth(1)).toContainText("Four days.")
})

test("the history says who did what, and a restore can be undone", async ({
  page,
  browser,
}) => {
  const question = await newFaq("Three days.")
  const name = await newPerson()
  await openAs(page, name, path)
  const edit = await act(page, question, "Edit")
  await edit.getByLabel("Answer").fill("Five days.")
  await edit.getByRole("button", { name: "Save" }).click()
  await expect(edit).toBeHidden()

  const owner = await (await browser.newContext()).newPage()
  await openAs(owner, "chu", "/dashboard/accounts")
  await owner.getByRole("button", { name: `Actions for ${name}` }).click()
  await owner.getByRole("menuitem", { name: "Lock", exact: true }).click()
  await openDialog(owner).getByRole("button", { name: "Lock" }).click()
  await expect(openDialog(owner)).toBeHidden()

  await owner.goto(path)
  await expect(menuOf(owner, question)).toBeEnabled()
  await act(owner, question, "History")
  await expect(versions(owner)).toHaveCount(2)
  await expect(versions(owner).first()).toContainText("Edited")
  await expect(versions(owner).first()).toContainText(name)
  await expect(versions(owner).first()).toContainText("Current")
  await expect(versions(owner).last()).toContainText("Created")
  await expect(versions(owner).last()).toContainText("System")
  await versions(owner).first().getByRole("button", { name: "View" }).click()
  await expect(versions(owner).first()).toContainText("Five days.")
  await expect(owner.getByRole("button", { name: "Restore" })).toHaveCount(0)

  const restore = async (at: number, answer: string) => {
    await versions(owner).nth(at).getByRole("button", { name: "View" }).click()
    await expect(versions(owner).nth(at)).toContainText(answer)
    await owner.getByRole("button", { name: "Restore" }).click()
    await expect(openDialog(owner)).toBeHidden()
    const dialog = await act(owner, question, "Edit")
    await expect(dialog.getByLabel("Answer")).toHaveValue(answer)
    await owner.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await act(owner, question, "History")
    await expect(versions(owner).first()).toContainText("Restored")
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
  const dialog = await act(page, question, "History")
  await expect(dialog.getByRole("alert")).toBeVisible({ timeout: 20_000 })
  await page.unroute(/_serverFn/)
  await dialog.getByRole("button", { name: "Try again" }).click()
  await expect(versions(page)).toHaveCount(1)

  await answerFaq(question, "Four days.")
  await page.reload()
  await act(page, question, "History")
  await expect(versions(page)).toHaveCount(2)
  await page.route(/_serverFn/, (route) => route.abort())
  const old = versions(page).last()
  await old.getByRole("button", { name: "View" }).click()
  await expect(old.getByRole("alert")).toContainText(
    "Could not read this version.",
    { timeout: 20_000 }
  )
  await expect(page.getByRole("button", { name: "Restore" })).toHaveCount(0)
  await page.unroute(/_serverFn/)
  await old.getByRole("button", { name: "Try again" }).click()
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
  const dialog = await act(page, question, "Edit")
  const answer = dialog.getByLabel("Answer")
  await answer.fill("Five days.")
  const ask = page.getByRole("alertdialog")
  await page.keyboard.press("Escape")
  await expect(ask).toBeVisible()
  await ask.getByRole("button", { name: "Keep typing" }).click()
  await expect(ask).toBeHidden()
  await expect(answer).toHaveValue("Five days.")
  await page.mouse.click(5, 5)
  await expect(ask).toBeVisible()
  await ask.getByRole("button", { name: "Discard" }).click()
  await expect(dialog).toBeHidden()
  await expect(menuOf(page, question)).toBeFocused()

  await act(page, question, "Edit")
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
  await choose(page, question, "Move up")
  const alert = page.getByRole("alert")
  await expect(alert).toContainText("the order may already have changed")
  await expect(alert).toBeInViewport()

  await act(page, question, "History")
  await versions(page).last().getByRole("button", { name: "View" }).click()
  await page.getByRole("button", { name: "Restore" }).click()
  await expect(versions(page).last().getByRole("alert")).toBeInViewport()
  await versions(page).first().getByRole("button", { name: "View" }).click()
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
  const dialog = await act(page, question, "Edit")
  const save = dialog.getByRole("button", { name: "Save" })
  await dialog.getByLabel("Question").fill(`${question} Now?`)
  await answerFaq(question, long("Four days."))
  await save.click()
  const alert = dialog.getByRole("alert")
  await expect(alert).toContainText("Someone else has just changed this.")
  await expect.poll(() => isUncovered(alert)).toBe(true)

  await dialog.getByRole("button", { name: "Show the new version" }).click()
  await expect(
    dialog.getByRole("region", { name: "The new version" })
  ).toBeFocused()
  await expect(save).toBeInViewport()

  await failWrites(page)
  await save.click()
  await expect(alert).toContainText("may already be saved")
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
  const dialog = await act(page, question, "Edit")
  await expect(dialog.getByRole("button", { name: "Save" })).toBeInViewport()
  await dialog.getByLabel("Question").fill(word)
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog).toBeHidden()
  await act(page, word, "Hide")
  expect(
    await openDialog(page).evaluate((box) => box.scrollWidth - box.clientWidth)
  ).toBe(0)
})

test("the new version says that it was hidden, and that it could not be read", async ({
  page,
}) => {
  const question = await newFaq()
  await openAs(page, "lan", path)
  const dialog = await act(page, question, "Edit")
  await dialog.getByLabel("Answer").fill("Five days.")
  await hideFaq(question)
  await page.route(/_serverFn/, (route) =>
    route.request().method() === "GET" ? route.abort() : route.continue()
  )
  await dialog.getByRole("button", { name: "Save" }).click()
  const alert = dialog.getByRole("alert")
  const show = dialog.getByRole("button", { name: "Show the new version" })
  await show.click()
  await expect(alert).toContainText("Could not read the new version.", {
    timeout: 20_000,
  })
  await page.unroute(/_serverFn/)
  await show.click()
  await expect(
    dialog.getByRole("region", { name: "The new version" })
  ).toContainText("Hidden")
})

test("a restored question that is hidden says that it still is", async ({
  page,
}) => {
  const question = await newFaq()
  await hideFaq(question)
  await openAs(page, "lan", path)
  await act(page, question, "History")
  await versions(page).last().getByRole("button", { name: "View" }).click()
  await page.getByRole("button", { name: "Restore" }).click()
  await expect(page.getByText("It is still hidden.")).toBeVisible()
  await expect(row(page, question)).toContainText("Hidden")
})
