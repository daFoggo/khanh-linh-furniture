import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { originOf } from "./helpers/ports"
import { hidden, sofa } from "./helpers/products"
import { article, draft } from "./helpers/shop"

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

for (const path of [
  "/login",
  "/missing",
  "/danh-muc/missing",
  "/tim-kiem?q=sofa",
  "/da-luu",
  "/bai-viet/missing",
]) {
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

const addresses = (sitemap: string) =>
  [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, address = ""]) => address
  )

test("robots.txt leads to the sitemap", async ({ request }) => {
  const robots = await request.get("/robots.txt")
  expect(robots.headers()["content-type"]).toContain("text/plain")
  expect(await robots.text()).toContain(`\nSitemap: ${site}/sitemap.xml\n`)

  const sitemap = await request.get("/sitemap.xml")
  expect(sitemap.headers()["content-type"]).toContain("application/xml")
  const found = addresses(await sitemap.text())
  expect(found).toEqual(
    expect.arrayContaining([
      home,
      `${site}/danh-muc`,
      `${site}/ho-tro`,
      `${site}/theo-phong/phong-khach`,
      `${site}/san-pham/${sofa}`,
      `${site}/bai-viet`,
      `${site}/bai-viet/${article}`,
      ...["sofa", "ghe", "ban", "giuong", "den", "khac", "ban-chay"].map(
        (kind) => `${site}/danh-muc/${kind}`
      ),
    ])
  )
  expect(found).not.toContain(`${site}/san-pham/${draft}`)
  expect(found).not.toContain(`${site}/san-pham/${hidden}`)
})

test("every address in the sitemap opens", async ({ request }) => {
  const found = addresses(await (await request.get("/sitemap.xml")).text())
  expect(found.length).toBeGreaterThan(0)
  const answers = await Promise.all(
    found.map(async (address) => {
      const response = await request.get(address, { maxRedirects: 0 })
      return `${address} ${response.status()}`
    })
  )
  expect(answers).toEqual(found.map((address) => `${address} 200`))
})

for (const address of [
  home,
  `${site}/danh-muc`,
  `${site}/ho-tro`,
  `${site}/theo-phong/phong-khach`,
  `${site}/san-pham/${sofa}`,
  `${site}/bai-viet`,
  `${site}/bai-viet/${article}`,
]) {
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
