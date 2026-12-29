import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { originOf } from "./helpers/ports"

const site = originOf("web")

const attributes = (page: Page, selector: string, name: string) =>
  page
    .locator(`head ${selector}`)
    .evaluateAll(
      (found, attribute) => found.map((tag) => tag.getAttribute(attribute)),
      name
    )

const pairs = (page: Page, selector: string, key: string, value: string) =>
  page
    .locator(`head ${selector}`)
    .evaluateAll(
      (found, [from = "", to = ""]) =>
        Object.fromEntries(
          found.map((tag) => [tag.getAttribute(from), tag.getAttribute(to)])
        ),
      [key, value]
    )

const head = async (page: Page) => ({
  title: await page.title(),
  robots: await attributes(page, 'meta[name="robots"]', "content"),
  description: await attributes(page, 'meta[name="description"]', "content"),
  canonical: await attributes(page, 'link[rel="canonical"]', "href"),
  languages: await pairs(page, 'link[rel="alternate"]', "hreflang", "href"),
  og: await pairs(page, 'meta[property^="og:"]', "property", "content"),
})

for (const path of ["/login", "/missing", "/danh-muc/missing"]) {
  test(`${path} is not indexed`, async ({ page }) => {
    await page.goto(path)
    expect(await head(page)).toMatchObject({
      robots: ["noindex"],
      canonical: [],
      languages: {},
    })
  })
}

const home = `${site}/`

test("the home page describes itself, without its query", async ({ page }) => {
  await page.goto("/?utm_source=x", { waitUntil: "networkidle" })
  const found = await head(page)
  expect(found).toMatchObject({
    title: "Khánh Linh",
    robots: ["index, follow"],
    canonical: [home],
    languages: {},
    og: {
      "og:title": "Khánh Linh",
      "og:description": found.description[0],
      "og:url": home,
      "og:locale": "vi_VN",
      "og:type": "website",
    },
  })
  expect(found.description).toHaveLength(1)
})

for (const path of ["/", "/sitemap.xml", "/robots.txt"]) {
  test(`a forged host changes no address in ${path}`, async ({ request }) => {
    const response = await request.get(path, {
      headers: { host: "evil.test", "x-forwarded-host": "evil.test" },
    })
    const body = await response.text()
    expect(body).toContain(site)
    expect(body).not.toContain("evil.test")
  })
}

test("robots.txt leads to the sitemap", async ({ request }) => {
  const robots = await request.get("/robots.txt")
  expect(robots.headers()["content-type"]).toContain("text/plain")
  expect(await robots.text()).toContain(`\nSitemap: ${site}/sitemap.xml\n`)

  const sitemap = await request.get("/sitemap.xml")
  expect(sitemap.headers()["content-type"]).toContain("application/xml")
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)]
  expect(urls.map(([, url]) => url)).toEqual(
    [
      "/",
      "/danh-muc",
      "/danh-muc/ban-chay",
      "/danh-muc/sofa",
      "/danh-muc/ghe",
      "/danh-muc/ban",
      "/danh-muc/giuong",
      "/danh-muc/den",
      "/danh-muc/khac",
      "/san-pham/sofa-vang",
      "/san-pham/ghe-canh",
      "/san-pham/ghe-den",
      "/san-pham/ban-tron",
      "/san-pham/giuong-go",
      "/san-pham/den-xanh",
      "/san-pham/tab-go",
      "/theo-phong/phong-khach",
      "/ho-tro",
    ].map((path) => site + path)
  )
})

for (const address of [home, `${site}/danh-muc`]) {
  test(`${address} can be indexed`, async ({ page }) => {
    const response = await page.goto(address)
    expect(response?.status()).toBe(200)
    expect(response?.request().redirectedFrom()).toBeNull()
    expect(await head(page)).toMatchObject({
      robots: ["index, follow"],
      canonical: [address],
    })
  })
}
