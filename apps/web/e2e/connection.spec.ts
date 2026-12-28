import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { signIn, vietnamese } from "./helpers/sign-in"

const texts = [
  {
    path: "",
    labels: undefined,
    accounts: "Accounts",
    offline: "Could not reach the service",
    unavailable: "The service is unavailable",
    retry: "Try again",
    name: "Name",
    email: "Email",
    password: "Password",
    create: "Add account",
    notSent: "Not sent. Check your internet connection, then try again.",
  },
  {
    path: "/vi",
    labels: vietnamese,
    accounts: "Tài khoản",
    offline: "Không kết nối được với dịch vụ",
    unavailable: "Dịch vụ tạm thời không hoạt động",
    retry: "Thử lại",
    name: "Tên",
    email: "Email",
    password: "Mật khẩu",
    create: "Thêm người",
    notSent: "Chưa gửi được. Hãy kiểm tra kết nối mạng rồi thử lại.",
  },
]

async function openPage(
  page: Page,
  name: "password" | "accounts",
  { path, labels }: (typeof texts)[0]
) {
  await page.goto(`/dashboard${path}/${name}`)
  await signIn(page, "chu", "password", labels)
  await expect(page).toHaveURL(`/dashboard${path}/${name}`)
  await page.waitForLoadState("networkidle")
}

for (const text of texts) {
  const language = text.path || "/"

  test(`${language}: a click without a connection says so`, async ({
    page,
    context,
  }) => {
    await openPage(page, "password", text)
    await context.setOffline(true)
    await page.getByRole("link", { name: text.accounts }).click()
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText(text.offline)
    await expect(heading).toBeFocused()
    await expect(page).toHaveTitle(text.offline)

    await page.getByRole("button", { name: text.retry }).click()
    await expect(heading).toBeFocused()

    await context.setOffline(false)
    await page.getByRole("button", { name: text.retry }).click()
    await expect(page.getByRole("table")).toBeVisible()
  })

  test(`${language}: a form without a connection sends nothing, also later`, async ({
    page,
    context,
  }) => {
    await openPage(page, "accounts", text)
    await page.getByRole("button", { name: text.create }).click()
    await context.setOffline(true)
    const dialog = page.getByRole("dialog")
    const field = dialog.getByLabel(text.name)
    const create = dialog.getByRole("button", { name: text.create })
    await field.fill("Never sent")
    await dialog.getByLabel(text.email).fill("never@example.test")
    await dialog
      .getByLabel(text.password, { exact: true })
      .fill("long enough for it")
    await create.click()
    await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
      text.notSent
    )
    await expect(field).toHaveValue("Never sent")
    await expect(create).toBeEnabled()

    await context.setOffline(false)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await page.reload()
    await expect(page.getByRole("table")).toContainText("chu@example.test")
    await expect(page.getByText("Never sent")).toHaveCount(0)
  })

  for (const [status, contentType, body] of [
    [502, "text/html", "<h1>secret of nginx</h1>"],
    [502, "application/json", '{"message":"secret of nginx"}'],
    [200, "text/html", "<h1>secret of the wifi</h1>"],
  ] as const) {
    test(`${language}: a foreign ${status} as ${contentType} is an outage`, async ({
      page,
    }) => {
      await openPage(page, "password", text)
      await page.route("**/_serverFn/**", (route) =>
        route.fulfill({ status, contentType, body })
      )
      const report = page.waitForRequest("**/api/browser-errors")
      await page.getByRole("link", { name: text.accounts }).click()
      const heading = page.getByRole("heading", { level: 1 })
      await expect(heading).toHaveText(text.unavailable)
      expect(await page.content()).not.toContain("secret of")
      const sent = (await report).postData() ?? ""
      expect(JSON.parse(sent)).toMatchObject({
        name: "ConnectionError",
        message: "Request failed: 502",
      })
      expect(sent).not.toContain("secret of")
    })
  }
}

test("the pages of the menu open without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard/")
  await signIn(page, "chu")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Hello, chu")
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  const menu = page.getByRole("navigation", { name: "Main menu" })
  await menu.getByRole("link", { name: "Password" }).click()
  await expect(heading).toHaveText("Password")
  await menu.getByRole("link", { name: "Accounts" }).click()
  await expect(heading).toHaveText("Could not reach the service")
})
