import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { newPerson } from "./helpers/people"
import { openAs, signIn, signOut } from "./helpers/sign-in"

async function change(page: Page, current: string, next: string) {
  await page.getByLabel("Current password").fill(current)
  await page.getByLabel("New password").fill(next)
  await page.getByRole("button", { name: "Change password" }).click()
}

test("a new password signs the other devices out", async ({
  page,
  browser,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const other = await (await browser.newContext()).newPage()
  await openAs(other, name, "/dashboard/password")

  await change(page, "not my password", "a brand new one")
  await expect(page.getByRole("alert")).toHaveText(
    "This is not your current password."
  )
  await expect(page.getByLabel("Current password")).toBeFocused()
  await change(page, "password", "a brand new one")
  await expect(page.getByText("Password changed")).toBeVisible()
  await page.reload()
  await expect(page).toHaveURL("/dashboard/password")
  await other.reload()
  await expect(other).toHaveURL(/error=ended$/)
  await signIn(other, name, "a brand new one")
  await expect(other).toHaveURL("/dashboard/password")
})

test("five wrong tries block the change, not the sign-in", async ({ page }) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const save = page.getByRole("button", { name: "Change password" })
  for (let turn = 0; turn < 5; turn += 1) {
    const answer = page.waitForResponse(/_serverFn/)
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await change(page, "not my password", "a brand new one")
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    expect(await (await answer).text()).toContain("wrong_password")
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await expect(save).toBeEnabled()
  }
  await change(page, "password", "a brand new one")
  await expect(page.getByRole("alert")).toHaveText(
    "Too many wrong tries. Wait 15 minutes, then try again."
  )
  await signOut(page)
  await expect(page).toHaveURL("/login")
  await signIn(page, name)
  await expect(page).toHaveURL(/\/dashboard\/?$/)
})

test("five wrong sign-ins block the email, and unknown ones look the same", async ({
  page,
}) => {
  const known = await newPerson()
  const submit = page.getByRole("button", { name: "Sign in" })
  await page.goto("/login")
  for (const name of [known, `nobody-${known}`]) {
    for (let turn = 0; turn < 5; turn += 1) {
      // oxlint-disable-next-line no-await-in-loop -- one try after the other
      await signIn(page, name, `wrong ${turn}`)
      // oxlint-disable-next-line no-await-in-loop -- one try after the other
      await expect(page.getByRole("alert")).toHaveText(
        "The email or password is wrong."
      )
      // oxlint-disable-next-line no-await-in-loop -- one try after the other
      await expect(submit).toBeEnabled()
    }
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await signIn(page, name)
    // oxlint-disable-next-line no-await-in-loop -- one try after the other
    await expect(page.getByRole("alert")).toHaveText(
      "Too many wrong tries. Wait 15 minutes, then try again."
    )
  }
})

test("a copied cookie is useless after the sign-out", async ({
  page,
  context,
}) => {
  await openAs(page, await newPerson(), "/dashboard/password")
  const cookies = await context.cookies()
  await signOut(page)
  await expect(page).toHaveURL("/login")
  await context.addCookies(cookies)
  await page.goto("/dashboard/password")
  await expect(page).toHaveURL(/error=ended$/)
})
