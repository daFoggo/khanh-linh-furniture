import { expect, test } from "@playwright/test"

import { originOf } from "./helpers/ports"

test.use({ javaScriptEnabled: false })

test("the sign-in says that it needs JavaScript", async ({ page }) => {
  await page.goto("/login")
  const note = page.locator("noscript").getByRole("note")
  await expect(note).toBeVisible()
  await expect(note).toContainText("Đăng nhập cần JavaScript.")
})

test("a page that failed names the failure in the title of the tab", async ({
  page,
}) => {
  for (const [address, title] of [
    ["/missing", "Không tìm thấy trang"],
    ["/danh-muc/khong-co", "Không tìm thấy trang"],
    ["/bai-viet/khong-co", "Không tìm thấy trang"],
    ["/dashboard/missing", "Không tìm thấy trang"],
    [originOf("webNotOpen"), "Shop chưa mở web"],
  ] as const) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(address)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    expect(await page.title(), address).toBe(title)
  }
})

test("a dashboard without its database names that in the title of the tab", async ({
  page,
}) => {
  const url = `${originOf("dashboardWithoutDatabase")}/dashboard/`
  await page.context().addCookies([{ name: "session", value: "any", url }])
  await page.goto(url)
  expect(await page.title()).toBe("Dịch vụ tạm thời không hoạt động")
})
