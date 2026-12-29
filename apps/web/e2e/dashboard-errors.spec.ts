import { expect, test } from "@playwright/test"

import {
  broken,
  dashboardLog as brokenLog,
  expectLogged,
  failAt,
} from "./helpers/broken"
import { originOf } from "./helpers/ports"
import { readLog } from "./helpers/server-log"
import { signIn } from "./helpers/sign-in"

const dashboardOrigin = originOf("dashboard")
const workingLog = "../dashboard/.output/error.log"

test("/dashboard/% is a static page whose home link opens the dashboard", async ({
  page,
}) => {
  await page.goto("/login?redirect=%2Fdashboard%2F")
  await signIn(page, "lan")
  await expect(page).toHaveURL(/\/dashboard\/?$/)

  const response = await page.goto(`${dashboardOrigin}/dashboard/%`)
  expect(response?.status()).toBe(400)
  expect(response?.headers()["content-security-policy"]).toContain(
    "default-src 'none'"
  )
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Địa chỉ trang không hợp lệ")
  await expect(page).toHaveTitle("Địa chỉ trang không hợp lệ")
  await expect(page.getByText("Mã tham chiếu")).toHaveCount(0)

  await page.getByRole("link", { name: "Về trang Tổng quan" }).click()
  await expect(page).toHaveURL(/\/dashboard\/?$/)
  await expect(heading).toHaveText("Chào lan")
})

for (const place of ["middleware", "root", "shell"]) {
  test(`a crash in the dashboard ${place} is a static page with its log line`, async ({
    page,
  }) => {
    await page.goto(`${broken}/login?redirect=%2Fdashboard%2F`)
    await signIn(page, "lan")
    await expect(page).toHaveURL(`${broken}/dashboard/`)

    await failAt(page, place)
    const address = `${broken}/dashboard/password?a=1`
    const response = await page.goto(address)
    expect(response?.status()).toBe(500)
    expect(await response?.text()).not.toContain("secret of")
    expect(response?.headers()["content-security-policy"]).toContain(
      "default-src 'none'"
    )
    await expect(page.locator("html")).toHaveAttribute("lang", "vi")
    const heading = page.getByRole("heading", { level: 1 })
    await expect(heading).toHaveText("Đã có lỗi xảy ra")
    const id = response?.headers()["x-request-id"] ?? ""
    expect(id).toBeTruthy()
    await expect(page.getByText(`Mã tham chiếu: ${id}`)).toBeVisible()
    await expectLogged(id, `secret of ${place}`, brokenLog)

    await page.context().clearCookies({ name: "fail" })
    await page.getByRole("link", { name: "Thử lại" }).click()
    await expect(page).toHaveURL(address)
    await expect(heading).toHaveText("Mật khẩu")
  })
}

test("sends a browser error report to the dashboard and writes it to the log", async ({
  page,
}) => {
  await page.goto("/login?redirect=%2Fdashboard%2Fpassword%3Fsecret%3D1")
  await signIn(page, "lan")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mật khẩu")
  await expect(
    page.getByRole("button", { name: /^Menu tài khoản/ })
  ).toBeEnabled()

  const message = `dashboard-thrown-${Date.now()}`
  const answer = page.waitForResponse("**/dashboard/api/browser-errors")
  await page.evaluate((text) => {
    setTimeout(() => {
      throw new TypeError(text)
    })
  }, message)
  const response = await answer
  expect(response.status()).toBe(204)
  expect(new URL(response.url()).pathname).toBe("/dashboard/api/browser-errors")
  expect(response.request().postDataJSON()).toMatchObject({
    name: "TypeError",
    message,
    path: "/dashboard/password",
  })

  await expect
    .poll(async () =>
      (await readLog(workingLog)).find(
        (line) => line.kind === "browser" && line.message === message
      )
    )
    .toMatchObject({
      kind: "browser",
      name: "TypeError",
      message,
      path: "/dashboard/password",
    })
})

test("answers health checks at /dashboard/api/health", async ({ request }) => {
  const response = await request.get("/dashboard/api/health")
  expect(response.status()).toBe(200)
  expect(response.headers()["cache-control"]).toBe("no-store")
  expect(await response.json()).toEqual({ ok: true })
})
