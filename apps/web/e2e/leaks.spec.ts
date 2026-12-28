import { expect, test } from "@playwright/test"

import { broken, dashboardLog, expectLogged, failAt } from "./helpers/broken"
import { accountMenu, signIn } from "./helpers/sign-in"

const accounts = "/dashboard/accounts"

for (const { place, path } of [
  { place: "function", path: accounts },
  { place: "loader", path: "/" },
  { place: "beforeLoad", path: "/" },
]) {
  test(`the HTML never holds the text of an error in a ${place}`, async ({
    page,
  }) => {
    if (path === accounts) {
      await page.goto(`${broken}/login?redirect=${path}`)
      await signIn(page, "chu")
      await expect(page).toHaveURL(broken + path)
    }
    await failAt(page, place)
    const response = await page.goto(broken + path)
    expect(response?.status()).toBe(500)
    expect(await response?.text()).not.toContain("secret of")
    await expectLogged(
      response?.headers()["x-request-id"] ?? "",
      `secret of ${place}`,
      path === accounts ? dashboardLog : undefined
    )
  })
}

for (const [place, method] of [
  ["function", "GET"],
  ["middleware", "POST"],
] as const) {
  test(`no answer holds the text of an error in a ${place}`, async ({
    page,
  }) => {
    await page.goto(`${broken}/login?redirect=/dashboard/password`)
    await signIn(page, "chu")
    await expect(accountMenu(page)).toBeEnabled()
    await failAt(page, place)
    const answers = page.waitForResponse(
      (response) =>
        response.url().includes("/_serverFn/") &&
        response.request().method() === method
    )
    if (method === "GET") {
      await page.getByRole("link", { name: "Accounts" }).click()
    } else {
      await page.getByLabel("Current password").fill("password")
      await page.getByLabel("New password").fill("long enough for it")
      await page.getByRole("button", { name: "Change password" }).click()
    }
    const answer = await answers
    expect(await answer.text()).not.toContain("secret of")
    await expectLogged(
      answer.headers()["x-request-id"] ?? "",
      `secret of ${place}`,
      dashboardLog
    )
  })
}
