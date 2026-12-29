import { expect, test } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import { signIn } from "./helpers/sign-in"

test("a guest signs in and arrives on the dashboard", async ({ page }) => {
  const problems = recordProblems(page)
  await page.goto("/login", { waitUntil: "networkidle" })
  await signIn(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  expect(problems).toEqual([])
})

test("the sign-in page goes back home and shows no demo account", async ({
  page,
}) => {
  await page.goto("/login")
  await expect(page.getByText("example.test")).toHaveCount(0)
  await page.getByRole("link", { name: "Trang chủ" }).click()
  await expect(page).toHaveURL("/")
})

test("a wrong email says so when the field is left, and the password can be read", async ({
  page,
}) => {
  await page.goto("/login", { waitUntil: "networkidle" })
  const email = page.getByLabel("Email")
  const password = page.getByLabel("Mật khẩu", { exact: true })
  await email.focus()
  await password.focus()
  await expect(email).toHaveAttribute("aria-invalid", "false")
  await email.fill("abc")
  await password.fill("secret")
  await expect(email).toHaveAccessibleDescription("Nhập địa chỉ email hợp lệ")
  await page.getByRole("button", { name: "Hiện mật khẩu" }).click()
  await expect(password).toHaveAttribute("type", "text")
  await page.getByRole("button", { name: "Ẩn mật khẩu" }).click()
  await expect(password).toHaveAttribute("type", "password")
})

for (const width of [320, 1280]) {
  test(`the sign-in page fits one view at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 })
    await page.goto("/login")
    const overflow = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement
      return [scrollWidth - innerWidth, scrollHeight - innerHeight]
    })
    expect(overflow).toEqual([0, 0])
  })
}
