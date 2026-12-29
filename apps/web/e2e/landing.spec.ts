import { expect, test } from "@playwright/test"

import { recordProblems } from "./helpers/problems"
import { signIn } from "./helpers/sign-in"

test("a guest signs in from the landing page and arrives on the dashboard", async ({
  page,
}) => {
  const problems = recordProblems(page)
  await page.goto("/", { waitUntil: "networkidle" })
  await expect(page.getByRole("button", { name: "Đăng xuất" })).toHaveCount(0)
  await page.getByRole("link", { name: "Đăng nhập" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused()
  await signIn(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  expect(problems).toEqual([])
})

test("a signed-in visitor opens the dashboard or signs out", async ({
  page,
}) => {
  await page.goto("/login?redirect=/")
  await signIn(page, "lan")
  await expect(
    page.getByText("Bạn đang đăng nhập bằng tài khoản lan")
  ).toBeVisible()
  await expect(page.getByRole("link", { name: "Đăng nhập" })).toHaveCount(0)
  await expect(
    page.getByRole("link", { name: "Mở bảng điều khiển" })
  ).toHaveAttribute("href", "/dashboard")
  const response = await page.reload()
  expect(response?.headers()["cache-control"]).toBe("private, no-store")
  await page.getByRole("button", { name: "Đăng xuất" }).click()
  await expect(page).toHaveURL("/login")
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

test("the landing gives its content room, and the name one line on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto("/")
  const heading = page.getByRole("heading", { level: 1 })
  const main = await page.getByRole("main").boundingBox()
  const name = await heading.boundingBox()
  expect(main?.width).toBeGreaterThan(440)
  expect((name?.x ?? 0) - (main?.x ?? 0)).toBeGreaterThanOrEqual(32)
  expect(
    await heading.evaluate((text) =>
      parseFloat(getComputedStyle(text).fontSize)
    )
  ).toBeGreaterThanOrEqual(30)
  await page.setViewportSize({ width: 320, height: 640 })
  const lines = await heading.evaluate(
    (element) =>
      element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)
  )
  expect(lines).toBeCloseTo(1)
})

for (const width of [320, 1280]) {
  for (const path of ["/", "/login"]) {
    test(`${path} fits one view at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 })
      await page.goto(path)
      const overflow = await page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement
        return [scrollWidth - innerWidth, scrollHeight - innerHeight]
      })
      expect(overflow).toEqual([0, 0])
    })
  }
}
