import { expect, test } from "@playwright/test"
import type { BrowserContext, Page } from "@playwright/test"

import { newFaq } from "./helpers/faqs"
import { holdRequests } from "./helpers/hold-requests"
import { newPerson } from "./helpers/people"
import { accountMenu, openAs, signIn, signOut } from "./helpers/sign-in"

const path = "/dashboard/faqs"

async function open(page: Page, question: string, item: string) {
  await page.getByRole("button", { name: `Actions for “${question}”` }).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
}

const edit = (page: Page) =>
  page.getByRole("dialog", { name: "Edit the question" })
const answer = (page: Page) => edit(page).getByLabel("Answer")
const ask = (page: Page) => page.getByRole("alertdialog")
const save = (page: Page) => edit(page).getByRole("button", { name: "Save" })
const ended = (page: Page) =>
  edit(page).getByRole("alert").filter({ hasText: "Your session has ended" })

async function type(page: Page, question: string) {
  await open(page, question, "Edit")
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

const keepTyping = (page: Page) =>
  ask(page).getByRole("button", { name: "Keep typing" }).click()

const lookAgain = (page: Page) =>
  page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))

async function openFromOverview(page: Page) {
  await openAs(page, "lan", "/dashboard/")
  await page.getByRole("main").getByRole("link", { name: "Questions" }).click()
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
    await expect(ask(page)).toContainText("Discard what you typed?")
    await expect(page).toHaveURL(path)
    await keepTyping(page)
    await expect(answer(page)).toHaveValue("Five days.")
    await goBack(page)
    await ask(page).getByRole("button", { name: "Discard" }).click()
    await expect(edit(page)).toBeHidden()
    await expect(page).toHaveURL(path)

    await open(page, question, "Edit")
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
  const skip = page.getByRole("link", { name: "Skip to the content" })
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
  await page
    .getByRole("navigation")
    .getByRole("link", { name: "Password" })
    .click()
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
  await expect(page.getByText("Changes saved")).toBeVisible()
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
  await ask(page).getByRole("button", { name: "Discard" }).click()
  await open(page, question, "Edit")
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
  await expect(accountMenu(other)).toBeVisible()
  await save(page).click()
  await expect(edit(page)).toBeHidden()
  await open(page, question, "Edit")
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
      page.getByText("Your session has ended", { exact: false })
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
  await open(page, question, "Hide")
  await context.clearCookies()
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Hide", exact: true })
    .click()
  await expect(page).toHaveURL(/\/login\?/)
  await expect(page.getByText("Your session has ended")).toBeVisible()
})

async function replacePerson(context: BrowserContext, name: string) {
  const other = await context.newPage()
  await other.goto("/dashboard/")
  await signOut(other)
  await expect(other).toHaveURL("/login")
  await expect(other.getByRole("button", { name: "Sign in" })).toBeEnabled()
  await other.goto("/login?redirect=/dashboard/")
  await signIn(other, name)
  await expect(accountMenu(other, new RegExp(name))).toBeVisible()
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
    await expect(accountMenu(page, new RegExp(next))).toBeVisible()
    await expect(edit(page)).toBeHidden()
    expect(asked).toEqual([])
    await expect(accountMenu(page)).toBeEnabled()
    await open(page, question, "History")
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
  await expect(ask(page)).toContainText("is not saved")
  await keepTyping(page)

  await loseAnswers(page)
  await save(page).click()
  const alert = edit(page).getByRole("alert")
  await expect(alert).toContainText("check the history of this question")
  await edit(page).getByRole("button", { name: "Cancel" }).click()
  await expect(ask(page)).toContainText("may not be saved")
  await keepTyping(page)

  await page.unroute(/_serverFn/)
  await save(page).click()
  await expect(alert).toContainText("Someone else has just changed this.")
  await expect(alert).toContainText("may be your own last save")
  await edit(page).getByRole("button", { name: "Cancel" }).click()
  await expect(ask(page)).toContainText("may not be saved")
  await ask(page).getByRole("button", { name: "Discard" }).click()

  await open(page, question, "Edit")
  await expect(answer(page)).toHaveValue("Five days.")
})

test("an account without an answer is not called unsaved either", async ({
  page,
}) => {
  const name = await newPerson()
  await openAs(page, "chu", "/dashboard/accounts")
  await page.getByRole("button", { name: `Actions for ${name}` }).click()
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click()
  const dialog = page.getByRole("dialog", { name })
  await dialog.getByLabel("Name").fill(`${name}-new`)
  await loseAnswers(page)
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(dialog.getByRole("alert")).toContainText("check the list")
  await page.keyboard.press("Escape")
  await expect(ask(page)).toContainText("may not be saved")
  await ask(page).getByRole("button", { name: "Discard" }).click()
  await expect(
    page.getByRole("button", { name: `Actions for ${name}-new` })
  ).toBeVisible()
})
