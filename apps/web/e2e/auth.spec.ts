import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdScripts } from "./helpers/hold-requests"
import { accountMenu, signIn, signOut } from "./helpers/sign-in"

const menuOf = (page: Page, name: string) =>
  accountMenu(page, new RegExp(`^Account menu of ${name}$`))

test("a guest signs in, returns to the page, and signs out", async ({
  page,
  context,
}) => {
  const bodies: Promise<string>[] = []
  page.on("response", (response) => {
    bodies.push(response.text().catch(() => ""))
  })

  await page.goto("/dashboard/password")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fpassword")

  await signIn(page, "lan", "wrong")
  await expect(page.getByRole("alert")).toHaveText(
    "The email or password is wrong."
  )

  await signIn(page, "lan")
  await expect(page).toHaveURL("/dashboard/password")
  await expect(menuOf(page, "lan")).toBeVisible()
  const response = await page.reload({ waitUntil: "networkidle" })
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
  await expect(menuOf(page, "lan")).toBeVisible()

  const [cookie] = await context.cookies()
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" })
  const text = (await Promise.all(bodies)).join("\n")
  expect(text).toContain("lan@example.test")
  expect(text).not.toContain(cookie?.value ?? "no cookie")

  await signOut(page)
  await expect(page).toHaveURL("/login")
  expect(await context.cookies()).toEqual([])
  await page.goto("/dashboard/password")
  await expect(page).toHaveURL(/\/login/)
})

test("sign-out waits until the page can handle it", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/password")
  await signIn(page, "lan")
  await expect(menuOf(page, "lan")).toBeVisible()
  const release = await holdScripts(page)
  await page.reload({ waitUntil: "commit" })
  await expect(accountMenu(page)).toBeDisabled()
  release()
  await signOut(page)
  await expect(page).toHaveURL("/login")
})

test("the next user does not see the previous one", async ({ page }) => {
  const visit = async (name: string) => {
    await page.goto("/login?redirect=/dashboard/password")
    await signIn(page, name)
    await expect(menuOf(page, name)).toBeVisible()
    await signOut(page)
    await expect(page).toHaveURL("/login")
  }
  await visit("lan")
  await visit("minh")
})

test("a background refresh without a session opens the sign-in page", async ({
  page,
  context,
}) => {
  await page.clock.install()
  await page.goto("/login?redirect=/dashboard/password")
  await signIn(page, "lan")
  await expect(menuOf(page, "lan")).toBeVisible()
  await context.clearCookies()
  await page.clock.fastForward(31_000)
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")))
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fpassword", {
    timeout: 3000,
  })
})

test("stays on this site after sign-in", async ({ page }) => {
  await page.goto("/login?redirect=/.//evil.test")
  await signIn(page, "lan")
  await expect(page).toHaveURL("/")
})

test("refuses a sign-in posted by another site", async ({ page, request }) => {
  await page.goto("/login")
  const posted = page.waitForRequest((r) => r.method() === "POST")
  await signIn(page, "lan")
  const original = await posted
  const send = (origin: string, site: string) =>
    request.post(original.url(), {
      headers: {
        ...original.headers(),
        origin,
        "sec-fetch-site": site,
      },
      data: original.postData() ?? "",
    })
  const own = new URL(original.url()).origin
  expect((await send(own, "same-origin")).status()).toBe(200)
  expect((await send("https://evil.test", "cross-site")).status()).toBe(403)
})

test("Back after a sign-in does not show an empty form", async ({ page }) => {
  await page.goto("/")
  await page.getByRole("link", { name: "Sign in" }).click()
  await expect(page).toHaveURL("/login")
  await signIn(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  await page.goBack()
  await expect(page).toHaveURL("/")
})

for (const [address, target] of [
  ["/login", /\/dashboard\/?$/],
  ["/login?redirect=/dashboard/password?a=2", "/dashboard/password?a=2"],
  ["/login?redirect=/login", /\/dashboard\/?$/],
  ["/vi/login", /\/dashboard\/vi\/?$/],
] as const) {
  test(`a signed-in visitor of ${address} goes on`, async ({ page }) => {
    await page.goto("/login?redirect=/")
    await signIn(page, "lan")
    await expect(page).toHaveURL("/")
    await page.goto(address)
    await expect(page).toHaveURL(target)
  })
}
