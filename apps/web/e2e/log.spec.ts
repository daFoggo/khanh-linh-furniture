import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { broken, failAt } from "./helpers/broken"
import { accountMenu, signIn } from "./helpers/sign-in"

async function nextReport(page: Page, act: () => Promise<unknown>) {
  const answer = page.waitForResponse("**/api/browser-errors")
  await act()
  const response = await answer
  expect(response.status()).toBe(204)
  const body: unknown = response.request().postDataJSON()
  return body
}

test("reports errors that nobody caught", async ({ page }) => {
  await page.goto("/login?secret=1")
  await expect(page.locator("html")).toBeVisible()
  const thrown = await nextReport(page, () =>
    page.evaluate(() => {
      setTimeout(() => {
        throw new TypeError("thrown")
      })
    })
  )
  expect(thrown).toMatchObject({ name: "TypeError", message: "thrown" })
  expect(thrown).toHaveProperty("path", "/login")
  const rejected = await nextReport(page, () =>
    page.evaluate(() => {
      void Promise.reject(new Error("rejected"))
    })
  )
  expect(rejected).toMatchObject({ message: "rejected" })
})

for (const app of ["", "/dashboard"]) {
  test(`${app}/api/browser-errors answers a report without a length`, async ({
    baseURL,
  }) => {
    const report = { name: "TypeError", message: "", stack: "", path: "/" }
    const send = async (size: number) => {
      const text = JSON.stringify(report).padEnd(size)
      const init = {
        method: "POST",
        headers: { "Sec-Fetch-Site": "same-origin" },
        body: new Blob([text]).stream(),
        duplex: "half",
      }
      const url = `${baseURL}${app}/api/browser-errors`
      // why: a refusal can close the connection while the rest is still sent, https://www.rfc-editor.org/rfc/rfc9110#section-15.5.14
      return fetch(url, init).then(
        ({ status }) => status,
        () => "closed"
      )
    }
    expect(await send(0)).toBe(204)
    expect([413, "closed"]).toContain(await send(900_000))
    expect(await send(0)).toBe(204)
  })
}

test("reports an error that the error page caught, not one of the backend", async ({
  page,
}) => {
  const reports: unknown[] = []
  page.on("request", (request) => {
    if (request.url().endsWith("/api/browser-errors")) {
      reports.push(request.postDataJSON())
    }
  })
  await page.goto(`${broken}/login?redirect=/dashboard/password`)
  await signIn(page, "chu")
  await expect(accountMenu(page)).toBeEnabled()
  await failAt(page, "function")
  const accounts = page.getByRole("link", { name: "Tài khoản" })
  await accounts.click()
  const again = page.getByRole("button", { name: "Thử lại" })
  await expect(again).toBeEnabled()
  expect(reports).toEqual([])

  await page.context().clearCookies({ name: "fail" })
  await page.goto(`${broken}/dashboard/password`)
  await expect(accountMenu(page)).toBeEnabled()
  await page.route("**/_serverFn/**", (route) => route.abort())
  await nextReport(page, () => accounts.click())
  expect(reports).toMatchObject([
    { name: "ConnectionError", path: "/dashboard/accounts" },
  ])
})

test("reports an error that a reload in the background causes", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/accounts")
  await signIn(page, "chu")
  await expect(accountMenu(page)).toBeEnabled()
  await page.getByRole("link", { name: "Mật khẩu" }).click()
  await expect(page).toHaveURL("/dashboard/password")

  await page.clock.setFixedTime(Date.now() + 60_000)
  await page.route("**/_serverFn/**", (route) => route.abort())
  expect(await nextReport(page, () => page.goBack())).toMatchObject({
    name: "ConnectionError",
    path: "/dashboard/accounts",
  })
})
