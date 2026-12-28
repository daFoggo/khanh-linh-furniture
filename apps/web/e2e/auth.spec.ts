import { EventEmitter, once } from "node:events"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { holdScripts } from "./helpers/hold-requests"
import { endSessionToken, newPerson } from "./helpers/people"
import { accountMenu, signIn, signOut } from "./helpers/sign-in"

const menuOf = (page: Page, name: string) =>
  accountMenu(page, new RegExp(`^Account menu of ${name}$`))

const passwordUrl = (url: URL) => url.pathname === "/dashboard/password"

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
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fpassword")
})

test("an ended session keeps its cookie on / and photo upload, then deletes it and warns once at sign-in", async ({
  page,
  context,
  baseURL,
}) => {
  const name = await newPerson()
  await page.goto("/login?redirect=/dashboard/password")
  await signIn(page, name)
  await expect(menuOf(page, name)).toBeVisible()
  const [cookie] = await context.cookies()
  expect(cookie).toBeDefined()
  if (!cookie) throw new Error("missing session cookie")
  await endSessionToken(cookie.value)

  await page.goto("/")
  expect(await context.cookies()).toMatchObject([
    { name: cookie.name, value: cookie.value },
  ])

  const upload = await page.request.post("/dashboard/api/photos", {
    headers: { origin: baseURL ?? "" },
    data: Buffer.from("not-a-photo"),
  })
  expect(upload.status()).toBe(401)
  expect(await context.cookies()).toMatchObject([
    { name: cookie.name, value: cookie.value },
  ])

  await page.goto("/dashboard/password")
  await expect(page).toHaveURL(
    "/login?redirect=%2Fdashboard%2Fpassword&error=ended"
  )
  await expect(page.getByText("Your session has ended")).toBeVisible()
  expect(await context.cookies()).toEqual([])

  await page.goto("/dashboard/password")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fpassword")
  await expect(page.getByText("Your session has ended")).toHaveCount(0)
})

test("a late response for an ended session never deletes a parallel sign-in cookie", async ({
  page,
  context,
}) => {
  const name = await newPerson()
  await page.goto("/login?redirect=/dashboard/password")
  await signIn(page, name)
  await expect(menuOf(page, name)).toBeVisible()
  const [first] = await context.cookies()
  expect(first).toBeDefined()
  if (!first) throw new Error("missing first session cookie")
  await endSessionToken(first.value)

  const gate = new EventEmitter()
  const fetched = once(gate, "fetched")
  const released = once(gate, "release")
  let deleteHeaders: string[] = []
  await page.route(passwordUrl, async (route) => {
    const response = await route.fetch({ maxRedirects: 0 })
    deleteHeaders = response
      .headersArray()
      .filter((header) => header.name.toLowerCase() === "set-cookie")
      .map((header) => header.value)
    gate.emit("fetched")
    await released
    await route.fulfill({ response })
  })

  const staleVisit = page.goto("/dashboard/password")
  await fetched
  expect(
    deleteHeaders.some((header) => header.startsWith(`${first.name}=`))
  ).toBe(true)

  const other = await context.newPage()
  await other.goto("/login?redirect=/dashboard/password")
  await signIn(other, name)
  await expect(menuOf(other, name)).toBeVisible()
  const afterSignIn = await context.cookies()
  const second = afterSignIn.find((cookie) => cookie.value !== first.value)
  expect(second).toBeDefined()

  gate.emit("release")
  await staleVisit
  await page.unroute(passwordUrl)

  const remaining = await context.cookies()
  expect(remaining.some((cookie) => cookie.value === second?.value)).toBe(true)
  await other.reload()
  await expect(other).toHaveURL("/dashboard/password")
  await expect(menuOf(other, name)).toBeVisible()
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
