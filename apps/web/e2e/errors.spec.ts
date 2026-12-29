import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { broken, dashboardLog, expectLogged, failAt } from "./helpers/broken"
import { holdScripts } from "./helpers/hold-requests"
import { originOf } from "./helpers/ports"
import { recordProblems } from "./helpers/problems"
import { accountMenu, signIn } from "./helpers/sign-in"

test("shows a refused permission, and the way home", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/accounts")
  await signIn(page, "lan")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Bạn không có quyền truy cập")

  const response = await page.goto("/dashboard/accounts")
  expect(response?.status()).toBe(403)
  expect(await response?.text()).toContain("Bạn không có quyền truy cập")
  await expect(page.getByRole("button", { name: "Thử lại" })).toHaveCount(0)
  await expect(accountMenu(page)).toBeVisible()

  await page.getByRole("link", { name: "Về trang Tổng quan" }).click()
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  await expect(heading).toHaveText("Chào lan")
})

test("an unavailable service works again after another try", async ({
  page,
}) => {
  const address = `${broken}/dashboard/accounts`
  await page.goto(`${broken}/login?redirect=/dashboard/accounts`)
  await signIn(page, "chu")
  await expect(page).toHaveURL(address)
  await failAt(page, "database")
  expect((await page.goto(address))?.status()).toBe(503)
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Dịch vụ tạm thời không hoạt động")

  await page.context().clearCookies({ name: "fail" })
  await page.getByRole("button", { name: "Thử lại" }).click()
  await expect(page.getByRole("table")).toContainText("chu@example.test")
})

test("a missing page leads home", async ({ page }) => {
  const response = await page.goto("/missing")
  expect(response?.status()).toBe(404)
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Không tìm thấy trang")
  await page.getByRole("link", { name: "Về trang chủ" }).click()
  await expect(page).toHaveURL("/")
})

for (const [user, role, name] of [
  ["chu", "button", "Thử lại"],
  ["lan", "link", "Về trang Tổng quan"],
] as const) {
  test(`the browser keeps the page the server sent to ${user}@`, async ({
    page,
  }) => {
    await page.goto(`${broken}/login?redirect=/dashboard/accounts`)
    await signIn(page, user)
    await expect(page).toHaveURL(`${broken}/dashboard/accounts`)
    await failAt(page, "database")
    await page.reload()
    const control = page.getByRole(role, { name })
    await expect(control).toBeVisible()

    const problems = recordProblems(page)
    const release = await holdScripts(page)
    await page.reload({ waitUntil: "commit" })
    const sent = await control.elementHandle()
    expect(await sent?.isDisabled()).toBe(role === "button")
    release()
    await expect(accountMenu(page)).toBeEnabled()
    expect(await sent?.evaluate((element) => element.isConnected)).toBe(true)
    expect(problems.filter((text) => !text.includes("status of"))).toEqual([])
  })
}

test("an unexpected failure names its line in the log", async ({ page }) => {
  const problems = recordProblems(page)
  const address = `${broken}/dashboard/accounts`
  await page.goto(`${broken}/login?redirect=/dashboard/accounts`)
  await signIn(page, "chu")
  await expect(page).toHaveURL(address)
  await failAt(page, "function")
  const response = await page.goto(address)
  const main = page.getByRole("main")
  const retry = page.getByRole("button", { name: "Thử lại" })
  const readReference = async () =>
    /Mã tham chiếu:\s+([\w-]+)/.exec(await main.innerText())?.[1] ?? ""
  await expect(retry).toBeEnabled()
  await expect(page).toHaveTitle("Đã có lỗi xảy ra")
  await expect(main).toContainText(
    "Đây là lỗi của hệ thống. Hãy đợi một lát rồi thử lại."
  )
  await expect(
    page.getByRole("link", { name: "Về trang Tổng quan" })
  ).toBeVisible()
  await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused()
  const first = await readReference()
  expect(first).toBe(response?.headers()["x-request-id"])
  await expectLogged(first, "secret of function", dashboardLog)

  await retry.click()
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
  await expect.poll(readReference).not.toBe(first)
  await expectLogged(await readReference(), "secret of function", dashboardLog)
  expect(problems.filter((line) => !line.includes("status of"))).toEqual([])
})

test("the reference of a loader is in the log", async ({ page }) => {
  await failAt(page, "loader")
  const response = await page.goto(broken)
  const id = response?.headers()["x-request-id"] ?? ""
  expect(await response?.text()).toContain(id)
  await expect(page.getByRole("button", { name: "Thử lại" })).toBeEnabled()
  await expect(page.getByText(`Mã tham chiếu: ${id}`)).toBeVisible()
  await expectLogged(id, "secret of loader")
})

const hideActivationByPlaywright = (page: Page) =>
  page.addInitScript(() =>
    Object.defineProperty(navigator, "userActivation", {
      value: { hasBeenActive: false },
    })
  )

test("a page that crashes on the server answers 500, without a reference", async ({
  page,
}) => {
  await failAt(page, "render")
  await hideActivationByPlaywright(page)
  const response = await page.goto(broken)
  expect(response?.status()).toBe(500)
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Đã có lỗi xảy ra")
  await expect(heading).not.toBeFocused()
  await expect(page.getByText("Mã tham chiếu:")).toHaveCount(0)
})

test("a refused page gets a title, the focus and no reference", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/accounts")
  await signIn(page, "lan")
  const heading = page.getByRole("heading", { level: 1 })
  const title = "Bạn không có quyền truy cập"
  await expect(heading).toHaveText(title)
  await expect(page).toHaveTitle(title)
  await expect(page.getByRole("main")).toContainText("vai trò Chủ shop")
  await expect(heading).not.toBeFocused()
  await expect(page.getByText("Mã tham chiếu:")).toHaveCount(0)

  await expect(accountMenu(page)).toBeEnabled()
  await page.getByRole("link", { name: "Về trang Tổng quan" }).click()
  await expect(heading).toHaveText("Chào lan")
  await expect(page).toHaveTitle("Tổng quan")
  await page.goBack()
  await expect(heading).toHaveText(title)
  await expect(heading).toBeFocused()
  await expect(page).toHaveTitle(title)
})

test("without a database visitors see the site, and nobody is signed out", async ({
  page,
}) => {
  const web = originOf("webWithoutDatabase")
  await page.context().addCookies([{ name: "session", value: "any", url: web }])
  expect((await page.goto(web))?.status()).toBe(200)
  await expect(page.getByRole("link", { name: "Đăng nhập" })).toBeVisible()
  await page.goto(`${web}/login`)
  await signIn(page, "lan")
  await expect(page.getByRole("alert")).toHaveText(
    "Không đăng nhập được. Hãy thử lại."
  )

  const dashboard = originOf("dashboardWithoutDatabase")
  const response = await page.goto(`${dashboard}/dashboard/`)
  expect(response?.status()).toBe(503)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Dịch vụ tạm thời không hoạt động"
  )
  expect(await page.context().cookies(web)).toMatchObject([
    { name: "session", value: "any" },
  ])
})
