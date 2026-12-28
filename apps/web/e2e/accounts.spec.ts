import { expect, test } from "@playwright/test"
import type { Browser, Page } from "@playwright/test"

import { newPerson } from "./helpers/people"
import { accountMenu, openAs, signIn } from "./helpers/sign-in"

const row = (page: Page, name: string) =>
  page.getByRole("row", { name: new RegExp(`^${name} `) })

async function act(page: Page, name: string, item: string) {
  await page.getByRole("button", { name: `Actions for ${name}` }).click()
  await page.getByRole("menuitem", { name: item, exact: true }).click()
  return page.getByRole("dialog", { name })
}

async function openOwner(browser: Browser, name = "chu") {
  const context = await browser.newContext()
  const page = await context.newPage()
  await openAs(page, name, "/dashboard/accounts")
  return page
}

const ended = "/login?redirect=%2Fdashboard%2Fpassword&error=ended"

test("an owner adds a person, who signs in", async ({ page, browser }) => {
  const owner = await openOwner(browser)
  const taken = await newPerson()
  const name = `bay-${taken}`
  await owner.getByRole("button", { name: "Add account" }).click()
  const dialog = owner.getByRole("dialog", { name: "Add account" })
  await dialog.getByLabel("Name").fill(name)
  await dialog.getByLabel("Email").fill(` ${taken.toUpperCase()}@Example.test `)
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("long enough for it")
  const add = dialog.getByRole("button", { name: "Add account" })
  await add.click()
  await expect(dialog.getByRole("alert")).toHaveText(
    "Another account uses this email."
  )
  await expect(dialog.getByLabel("Email")).toBeFocused()
  await dialog.getByLabel("Email").fill(`${name}@example.test`)
  await add.click()
  await expect(dialog).toBeHidden()
  await expect(row(owner, name)).toContainText("Staff")
  await expect(owner.getByRole("button", { name: "Add account" })).toBeFocused()

  await page.goto("/login")
  await signIn(page, name, "long enough for it")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    `Hello, ${name}`
  )
})

test("on a phone the role and the lock stand under the name", async ({
  page,
}) => {
  const name = await newPerson()
  await page.setViewportSize({ width: 390, height: 844 })
  await openAs(page, "chu", "/dashboard/accounts")
  const head = page.getByRole("rowheader").filter({ hasText: name })
  await expect(head.getByText("Staff")).toBeVisible()
  await expect(head.getByText("Active", { exact: true })).toBeVisible()
  const lock = await act(page, name, "Lock")
  await lock.getByRole("button", { name: "Lock" }).click()
  await expect(head.getByText("Locked", { exact: true })).toBeVisible()
})

test("a locked person leaves at once, and comes back after the unlock", async ({
  page,
  browser,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const owner = await openOwner(browser)
  const lock = await act(owner, name, "Lock")
  await lock.getByRole("button", { name: "Lock" }).click()
  await expect(row(owner, name)).toContainText("Locked")

  await page.reload()
  await expect(page).toHaveURL(ended)
  await expect(page.getByText("Your session has ended")).toBeVisible()
  await signIn(page, name)
  await expect(page.getByRole("alert")).toHaveText(
    "The email or password is wrong."
  )

  const unlock = await act(owner, name, "Unlock")
  await unlock.getByRole("button", { name: "Unlock" }).click()
  await expect(row(owner, name)).toContainText("Active")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expect(page).toHaveURL("/dashboard/password")
})

test("a reset ends the open pages and the old password", async ({
  page,
  browser,
}) => {
  const name = await newPerson()
  await openAs(page, name, "/dashboard/password")
  const owner = await openOwner(browser)
  const dialog = await act(owner, name, "Reset password")
  await dialog.getByLabel("New password").fill("a brand new one")
  await dialog.getByRole("button", { name: "Reset password" }).click()
  await expect(owner.getByText("Password reset")).toBeVisible()

  await page.getByLabel("Current password").fill("password")
  await page.getByLabel("New password").fill("long enough for it")
  await page.getByRole("button", { name: "Change password" }).click()
  await expect(page).toHaveURL(ended)
  await signIn(page, name)
  await expect(page.getByRole("alert")).toBeVisible()
  await signIn(page, name, "a brand new one")
  await expect(page).toHaveURL("/dashboard/password")
})

test("a person who is no longer an owner loses the page and the menu", async ({
  page,
  browser,
}) => {
  const name = await newPerson("owner")
  await openAs(page, name, "/dashboard/accounts")
  const owner = await openOwner(browser)
  const dialog = await act(owner, name, "Edit")
  await dialog.getByLabel("Role").selectOption("Staff")
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(row(owner, name)).toContainText("Staff")

  const response = await page.reload()
  expect(response?.status()).toBe(403)
  await expect(accountMenu(page)).toBeVisible()
  await expect(
    page.getByRole("navigation").getByRole("link", { name: "Accounts" })
  ).toHaveCount(0)
})

test("on your own row only the name can change", async ({ page }) => {
  const name = await newPerson("owner")
  await openAs(page, name, "/dashboard/accounts")
  await expect(row(page, name)).toContainText("You")
  await page.getByRole("button", { name: `Actions for ${name}` }).click()
  await expect(page.getByRole("menuitem")).toHaveText(["Edit"])
  await page.getByRole("menuitem", { name: "Edit" }).click()
  const dialog = page.getByRole("dialog", { name })
  await expect(dialog.getByLabel("Role")).toHaveCount(0)
  await dialog.getByLabel("Name").fill(`${name}-new`)
  await dialog.getByRole("button", { name: "Save" }).click()
  await expect(
    accountMenu(page, new RegExp(`^Account menu of ${name}-new$`))
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: `Actions for ${name}-new` })
  ).toBeFocused()
})

test("a dialog that is closed keeps nothing", async ({ page }) => {
  await openAs(page, "chu", "/dashboard/accounts")
  const add = page.getByRole("button", { name: "Add account" })
  await add.click()
  const dialog = page.getByRole("dialog", { name: "Add account" })
  await dialog.getByLabel("Name").fill("Draft")
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "Discard" }).click()
  await expect(dialog).toBeHidden()
  await expect(add).toBeFocused()
  await add.click()
  await expect(dialog.getByLabel("Name")).toHaveValue("")
})

test("the functions of the page answer owners only", async ({
  page,
  browser,
}) => {
  const owner = await openOwner(browser)
  const asked = owner.waitForRequest((request) => request.method() === "POST")
  const name = await newPerson()
  await owner.reload()
  await expect(accountMenu(owner)).toBeEnabled()
  const dialog = await act(owner, name, "Lock")
  await dialog.getByRole("button", { name: "Lock" }).click()
  const original = await asked
  expect(new URL(original.url()).pathname).toMatch(/^\/dashboard\/_serverFn\//)
  await expect(row(owner, name)).toContainText("Locked")

  const send = async (from: Page) => {
    const {
      cookie: _cookie,
      "x-shown-user": _shown,
      ...headers
    } = original.headers()
    const answer = await from.request.post(original.url(), {
      headers: { ...headers, origin: new URL(original.url()).origin },
      data: original.postData() ?? "",
    })
    return answer
  }
  await openAs(page, "lan", "/dashboard/")
  expect(await (await send(page)).text()).toContain("role_required")
  const allowed = await send(owner)
  expect(allowed.status()).toBe(200)
  expect(await allowed.text()).not.toContain("error")
  await page.context().clearCookies()
  expect(await (await send(page)).text()).toContain("/login")
})
