import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { broken, dashboardLog, expectLogged, failAt } from "./helpers/broken"
import { holdScripts } from "./helpers/hold-requests"
import { originOf } from "./helpers/ports"
import { recordProblems } from "./helpers/problems"
import { accountMenu, signIn, vietnamese } from "./helpers/sign-in"

test("shows a refused permission, and the way home", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/accounts")
  await signIn(page, "lan")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("You do not have access")

  const response = await page.goto("/dashboard/accounts")
  expect(response?.status()).toBe(403)
  expect(await response?.text()).toContain("You do not have access")
  await expect(page.getByRole("button", { name: "Try again" })).toHaveCount(0)
  await expect(accountMenu(page)).toBeVisible()

  await page.getByRole("link", { name: "Go to the overview" }).click()
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  await expect(heading).toHaveText("Hello, lan")
})

const languages = [
  {
    path: "",
    lang: "en",
    unavailable: "The service is unavailable",
    retry: "Try again",
    missing: "Page not found",
    home: "Go to the home page",
    labels: undefined,
  },
  {
    path: "/vi",
    lang: "vi",
    unavailable: "Dịch vụ tạm thời không hoạt động",
    retry: "Thử lại",
    missing: "Không tìm thấy trang",
    home: "Về trang chủ",
    labels: vietnamese,
  },
]
for (const text of languages) {
  const name = text.path || "/"

  test(`${name}: an unavailable service works again after another try`, async ({
    page,
  }) => {
    const address = `${broken}/dashboard${text.path}/accounts`
    await page.goto(
      `${broken}${text.path}/login?redirect=/dashboard${text.path}/accounts`
    )
    await signIn(page, "chu", "password", text.labels)
    await expect(page).toHaveURL(address)
    await failAt(page, "database")
    expect((await page.goto(address))?.status()).toBe(503)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.unavailable)

    await page.context().clearCookies({ name: "fail" })
    await page.getByRole("button", { name: text.retry }).click()
    await expect(page.getByRole("table")).toContainText("chu@example.test")
  })

  test(`${name}: a missing page leads home`, async ({ page }) => {
    const response = await page.goto(`${text.path}/missing`)
    expect(response?.status()).toBe(404)
    await expect(page.locator("html")).toHaveAttribute("lang", text.lang)
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.missing)
    await page.getByRole("link", { name: text.home }).click()
    await expect(page).toHaveURL(`${text.path}/`)
  })
}

for (const [user, role, name] of [
  ["chu", "button", "Try again"],
  ["lan", "link", "Go to the overview"],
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

const unexpected = [
  {
    path: "",
    title: "Something went wrong",
    text: "The problem is on our side. Wait a moment, then try again.",
    reference: /Reference:\s+([\w-]+)/,
    retry: "Try again",
    home: "Go to the overview",
  },
  {
    path: "/vi",
    title: "Đã có lỗi xảy ra",
    text: "Đây là lỗi của hệ thống. Hãy đợi một lát rồi thử lại.",
    reference: /Mã tham chiếu:\s+([\w-]+)/,
    retry: "Thử lại",
    home: "Về trang Tổng quan",
  },
]
for (const text of unexpected) {
  test(`${text.path || "/"}: an unexpected failure names its line in the log`, async ({
    page,
  }) => {
    const problems = recordProblems(page)
    const address = `${broken}/dashboard${text.path}/accounts`
    await page.goto(
      `${broken}${text.path}/login?redirect=/dashboard${text.path}/accounts`
    )
    await signIn(page, "chu", "password", text.path ? vietnamese : undefined)
    await expect(page).toHaveURL(address)
    await failAt(page, "function")
    const response = await page.goto(address)
    const main = page.getByRole("main")
    const retry = page.getByRole("button", { name: text.retry })
    const readReference = async () =>
      text.reference.exec(await main.innerText())?.[1] ?? ""
    await expect(retry).toBeEnabled()
    await expect(page).toHaveTitle(text.title)
    await expect(main).toContainText(text.text)
    await expect(page.getByRole("link", { name: text.home })).toBeVisible()
    await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused()
    const first = await readReference()
    expect(first).toBe(response?.headers()["x-request-id"])
    await expectLogged(first, "secret of function", dashboardLog)

    await retry.click()
    await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
    await expect.poll(readReference).not.toBe(first)
    await expectLogged(
      await readReference(),
      "secret of function",
      dashboardLog
    )
    expect(problems.filter((line) => !line.includes("status of"))).toEqual([])
  })
}

test("the reference of a loader is in the log", async ({ page }) => {
  await failAt(page, "loader")
  const response = await page.goto(broken)
  const id = response?.headers()["x-request-id"] ?? ""
  expect(await response?.text()).toContain(id)
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled()
  await expect(page.getByText(`Reference: ${id}`)).toBeVisible()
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
  await expect(heading).toHaveText("Something went wrong")
  await expect(heading).not.toBeFocused()
  await expect(page.getByText("Reference:")).toHaveCount(0)
})

test("a refused page gets a title, the focus and no reference", async ({
  page,
}) => {
  await page.goto("/login?redirect=/dashboard/accounts")
  await signIn(page, "lan")
  const heading = page.getByRole("heading", { level: 1 })
  const title = "You do not have access"
  await expect(heading).toHaveText(title)
  await expect(page).toHaveTitle(title)
  await expect(page.getByRole("main")).toContainText("the role Owner")
  await expect(heading).not.toBeFocused()
  await expect(page.getByText("Reference:")).toHaveCount(0)

  await expect(accountMenu(page)).toBeEnabled()
  await page.getByRole("link", { name: "Go to the overview" }).click()
  await expect(heading).toHaveText("Hello, lan")
  await expect(page).toHaveTitle("Overview")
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
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible()
  await page.goto(`${web}/login`)
  await signIn(page, "lan")
  await expect(page.getByRole("alert")).toHaveText(
    "Could not sign in. Try again."
  )

  const dashboard = originOf("dashboardWithoutDatabase")
  const response = await page.goto(`${dashboard}/dashboard/`)
  expect(response?.status()).toBe(503)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "The service is unavailable"
  )
  expect(await page.context().cookies(web)).toMatchObject([
    { name: "session", value: "any" },
  ])
})
