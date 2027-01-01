import { expect, test } from "@playwright/test"

import { originOf } from "./helpers/ports"
import { recordProblems } from "./helpers/problems"
import { openAs, signIn } from "./helpers/sign-in"

const site = originOf("web")

test("the home page is in Vietnamese", async ({ page }) => {
  const problems = recordProblems(page)
  const response = await page.goto("/", { waitUntil: "networkidle" })
  expect(await response?.text()).toMatch(/Xem tất cả \d+ sản phẩm<\/a>/)
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
  await expect(
    page.getByRole("link", { name: /^Xem tất cả \d+ sản phẩm$/ })
  ).toBeVisible()
  await expect(page).toHaveTitle(
    "Nội thất Khánh Linh: sofa, bàn ghế, giường, tủ, đèn"
  )
  expect(problems).toEqual([])
})

test("each page has its own title in the tab", async ({ page }) => {
  await page.goto("/login?redirect=/dashboard/password")
  await expect(page).toHaveTitle("Đăng nhập")
  await signIn(page, "lan")
  await expect(page).toHaveTitle("Mật khẩu")
  await page.goto("/dashboard/")
  await expect(page).toHaveTitle("Tổng quan")
})

const noSwitch = "[hreflang], [lang]:not(html)"

test("no page offers another language", async ({ page }) => {
  for (const path of ["/", "/login", "/missing"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(path)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page.locator(noSwitch), path).toHaveCount(0)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page.getByText(/^(EN|VI)/), path).toHaveCount(0)
  }
  await openAs(page, "chu", "/dashboard/")
  for (const path of ["", "faqs", "accounts", "password", "missing"]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(`/dashboard/${path}`)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page.locator(noSwitch), path).toHaveCount(0)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(page.getByText(/^(EN|VI)/), path).toHaveCount(0)
  }
})

const old = [
  ["/vi", "/"],
  ["/vi/", "/"],
  ["/vi/?utm_source=x", "/?utm_source=x"],
  [
    "/vi/login?redirect=%2Fdashboard%2Fvi%2Fpassword&error=ended",
    "/login?redirect=%2Fdashboard%2Fvi%2Fpassword&error=ended",
  ],
  ["/dashboard/vi", "/dashboard/"],
  ["/dashboard/vi/", "/dashboard/"],
  ["/dashboard/vi/password?a=1&b=%2Fx", "/dashboard/password?a=1&b=%2Fx"],
  ["/vi//evil.test/x", "/evil.test/x"],
  ["/vi///evil.test", "/evil.test"],
  ["/vi/.//evil.test", "/evil.test"],
  [String.raw`/vi/\evil.test`, "/evil.test"],
  ["/vi/%09/evil.test", "/%09/evil.test"],
  ["/vi/%2Fevil.test", "/%2Fevil.test"],
  ["/vi/https://evil.test", "/https://evil.test"],
  ["/dashboard/vi//evil.test", "/dashboard/evil.test"],
] as const

for (const [address, target] of old) {
  test(`the old address ${address} leads to ${target} for good`, async ({
    request,
  }) => {
    const response = await request.get(site + address, { maxRedirects: 0 })
    expect(response.status()).toBe(308)
    const { location = "" } = response.headers()
    const { origin, pathname, search } = new URL(location, site)
    expect([origin, pathname + search]).toEqual([site, target])
  })
}

test("the dashboard moves an old address by itself too", async ({
  request,
}) => {
  const response = await request.get(
    `${originOf("dashboard")}/dashboard/vi/login?redirect=%2F`,
    { maxRedirects: 0 }
  )
  expect(response.status()).toBe(308)
  expect(response.headers().location).toBe("/dashboard/login?redirect=%2F")
})

for (const address of ["/video", "/en/login", "/dashboard/video"]) {
  test(`${address} was never an address`, async ({ request }) => {
    const response = await request.get(address, { maxRedirects: 0 })
    expect(response.status()).toBe(404)
  })
}

test("an old link into the dashboard survives the sign-in", async ({
  page,
}) => {
  await page.goto("/dashboard/vi/password")
  await expect(page).toHaveURL("/login?redirect=%2Fdashboard%2Fpassword")
  await page.goto("/vi/login?redirect=%2Fdashboard%2Fvi%2Fpassword")
  await signIn(page, "lan")
  await expect(page).toHaveURL("/dashboard/password")
})

for (const [redirect, target] of [
  ["/vi//evil.test/x", "/evil.test/x"],
  ["/vi/.//evil.test", "/evil.test"],
] as const) {
  test(`a sign-in with ${redirect} stays on this site`, async ({
    page,
    baseURL,
  }) => {
    const left: string[] = []
    page.on("request", (request) => {
      if (!request.url().startsWith(`${baseURL}/`)) left.push(request.url())
    })
    await page.goto(`/login?${new URLSearchParams({ redirect }).toString()}`)
    await signIn(page, "lan")
    await expect(page).toHaveURL(target)
    expect(left).toEqual([])
  })
}

test("a browser in another language gets the same page", async ({
  request,
}) => {
  const response = await request.get("/", {
    headers: { "Accept-Language": "en", Cookie: "PARAGLIDE_LOCALE=en" },
  })
  const html = await response.text()
  expect(html).toContain('<html lang="vi"')
  expect(html).toMatch(/Xem tất cả \d+ sản phẩm/)
  expect(response.headers().vary ?? "").not.toMatch(/language|cookie/i)
})

test("an address that starts with two slashes stays on the site", async ({
  request,
  baseURL,
}) => {
  const response = await request.get(`${baseURL}//login`, { maxRedirects: 0 })
  expect(response.status()).toBe(308)
  expect(response.headers().location).toBe(`${baseURL}/login`)
})
