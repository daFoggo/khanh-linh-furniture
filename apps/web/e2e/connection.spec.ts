import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { signIn } from "./helpers/sign-in"

async function openPage(page: Page, name: "password" | "accounts") {
  await page.goto(`/dashboard/${name}`)
  await signIn(page, "chu")
  await expect(page).toHaveURL(`/dashboard/${name}`)
  await page.waitForLoadState("networkidle")
}

test("a click without a connection says so", async ({ page, context }) => {
  await openPage(page, "password")
  await context.setOffline(true)
  await page.getByRole("link", { name: "Tài khoản" }).click()
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Không kết nối được với dịch vụ")
  await expect(heading).toBeFocused()
  await expect(page).toHaveTitle("Không kết nối được với dịch vụ")

  await page.getByRole("button", { name: "Thử lại" }).click()
  await expect(heading).toBeFocused()

  await context.setOffline(false)
  await page.getByRole("button", { name: "Thử lại" }).click()
  await expect(page.getByRole("table")).toBeVisible()
})

test("a form without a connection sends nothing, also later", async ({
  page,
  context,
}) => {
  await openPage(page, "accounts")
  await page.getByRole("button", { name: "Thêm người" }).click()
  await context.setOffline(true)
  const dialog = page.getByRole("dialog")
  const field = dialog.getByLabel("Tên")
  const create = dialog.getByRole("button", { name: "Thêm người" })
  await field.fill("Never sent")
  await dialog.getByLabel("Email").fill("never@example.test")
  await dialog
    .getByLabel("Mật khẩu", { exact: true })
    .fill("long enough for it")
  await create.click()
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "Chưa gửi được. Hãy kiểm tra kết nối mạng rồi thử lại."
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
  test(`a foreign ${status} as ${contentType} is an outage`, async ({
    page,
  }) => {
    await openPage(page, "password")
    await page.route("**/_serverFn/**", (route) =>
      route.fulfill({ status, contentType, body })
    )
    const report = page.waitForRequest("**/api/browser-errors")
    await page.getByRole("link", { name: "Tài khoản" }).click()
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText("Dịch vụ tạm thời không hoạt động")
    expect(await page.content()).not.toContain("secret of")
    const sent = (await report).postData() ?? ""
    expect(JSON.parse(sent)).toMatchObject({
      name: "ConnectionError",
      message: "Request failed: 502",
    })
    expect(sent).not.toContain("secret of")
  })
}

test("the pages of the menu open without a connection", async ({
  page,
  context,
}) => {
  await page.goto("/dashboard/")
  await signIn(page, "chu")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Chào chu")
  await page.waitForLoadState("networkidle")
  await context.setOffline(true)
  const menu = page.getByRole("navigation", { name: "Menu chính" })
  await menu.getByRole("link", { name: "Mật khẩu" }).click()
  await expect(heading).toHaveText("Mật khẩu")
  await menu.getByRole("link", { name: "Tài khoản" }).click()
  await expect(heading).toHaveText("Không kết nối được với dịch vụ")
})

test("only the pages in the menu of this person load ahead", async ({
  page,
}) => {
  const loaded: string[] = []
  page.on("request", (request) => {
    const file = /\/assets\/(\w+)-[^/]*\.js$/.exec(request.url())?.[1]
    if (file) loaded.push(file)
  })
  await page.goto("/dashboard/password")
  await signIn(page, "lan")
  await expect.poll(() => loaded).toContain("faqs")
  await page.waitForLoadState("networkidle")
  expect(loaded).not.toContain("accounts")
})
