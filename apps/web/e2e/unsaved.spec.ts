import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { newFaq } from "./helpers/faqs"
import { holdRequests } from "./helpers/hold-requests"
import { openAs } from "./helpers/sign-in"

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
