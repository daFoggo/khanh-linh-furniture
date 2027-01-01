import { randomUUID } from "node:crypto"

import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import { createProduct } from "@workspace/db/products"
import { isSampleValue } from "@workspace/db/sample-values"
import sharp from "sharp"

import { appUrl } from "./helpers/database"
import { originOf } from "./helpers/ports"
import { hidden, longName, sofa } from "./helpers/products"
import { article, draft, setHidden, stools } from "./helpers/shop"
import { openAs } from "./helpers/sign-in"

const site = originOf("web")
const db = createDb(appUrl)
test.afterAll(() => db.$client.end())

async function addPlainProduct(slug: string, name: string) {
  const { rows } = await db.$client.query<{ photo: string; kind: number }>(
    "select photo_id as photo, category_id as kind from product_photo join product on product.id = product_id where slug = 'tab-go'"
  )
  const [like] = rows
  if (!like) throw new Error("no product to copy")
  const saved = await createProduct(
    db,
    {
      slug,
      name,
      categoryId: like.kind,
      material: "Gỗ",
      description: "",
      specs: [],
      customSize: false,
      bestSeller: false,
      wide: false,
      hanging: false,
      tileScale: 100,
      colours: [],
      sizes: [{ name: "Tiêu chuẩn", width: 80, depth: 80, height: 80 }],
      variants: [
        {
          colour: null,
          size: "Tiêu chuẩn",
          price: 2_000_000,
          stock: { state: "in-stock" },
        },
      ],
      photos: [
        {
          photoId: like.photo,
          colour: null,
          role: "main",
          alt: name,
          focusX: 50,
          focusY: 50,
          box: null,
        },
      ],
    },
    { userId: null, publish: true }
  )
  if (typeof saved === "string") throw new Error(`${slug}: ${saved}`)
}

function textsIn(value: unknown): string[] {
  if (typeof value === "string") return [value]
  return typeof value === "object" && value !== null
    ? Object.values(value).flatMap(textsIn)
    : []
}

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
  card: await attributes(page, 'meta[name="twitter:card"]', "content"),
  facts: (
    await page.locator('script[type="application/ld+json"]').allTextContents()
  ).map((text): Record<string, unknown> => JSON.parse(text)),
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
const shopImage = /^\/chia-se-v1\.jpg$/
const drawn = (folder: string) =>
  new RegExp(`^/anh/chia-se/${folder}-[0-9a-f]{8}\\.jpg$`)
const maxImageBytes = 300_000

type Row = {
  path: string
  title: string
  description: string
  image: RegExp
  facts: string[]
}
const pages: Record<string, Row> = {
  home: {
    path: "/",
    title: "Nội thất Khánh Linh: sofa, bàn ghế, giường, tủ, đèn",
    description: "Sofa, bàn ghế, giường, tủ và đèn có sẵn.",
    image: shopImage,
    facts: ["WebSite", "Organization"],
  },
  everything: {
    path: "/danh-muc",
    title: "Tất cả nội thất: sofa, bàn ghế, giường, tủ, đèn | Khánh Linh",
    description: "mẫu nội thất có ảnh, giá và kích thước.",
    image: shopImage,
    facts: ["BreadcrumbList"],
  },
  "a next page": {
    path: "/danh-muc?trang=2",
    title: "Tất cả nội thất, trang 2 | Khánh Linh",
    description: "qua Zalo. Trang 2.",
    image: shopImage,
    facts: ["BreadcrumbList"],
  },
  "best sellers": {
    path: "/danh-muc/ban-chay",
    title: "Nội thất bán chạy | Khánh Linh",
    description: "món khách mua nhiều nhất ở Khánh Linh.",
    image: shopImage,
    facts: ["BreadcrumbList"],
  },
  "a kind": {
    path: "/danh-muc/sofa",
    title: "Sofa phòng khách, căn hộ nhỏ và nhà phố | Khánh Linh",
    description: "mẫu sofa có ảnh, giá, màu và kích thước từng mẫu.",
    image: drawn("danh-muc/sofa"),
    facts: ["BreadcrumbList"],
  },
  "a product with choices": {
    path: `/san-pham/${sofa}`,
    title: "Sofa Nhiều Cỡ, gỗ | Khánh Linh",
    description: "Đệm hai lớp.",
    image: drawn(`san-pham/${sofa}`),
    facts: ["ProductGroup", "BreadcrumbList"],
  },
  "a product without choices, on a real photo": {
    path: `/san-pham/${longName}`,
    title:
      "Bộ sofa góc chữ L kèm ghế thư giãn và bục gác chân bọc nhung Ý chống bám lông thú cưng Hoàng Hôn Trên Sông Hồng, gỗ | Khánh Linh",
    description: "Xem ảnh, giá và hỏi shop qua Zalo.",
    image: drawn(`san-pham/${longName}`),
    facts: ["Product", "BreadcrumbList"],
  },
  "a room": {
    path: "/theo-phong/phong-khach",
    title: "Nội thất phòng khách: chọn món theo ảnh | Khánh Linh",
    description: "Phòng khách ",
    image: drawn("theo-phong/phong-khach"),
    facts: ["BreadcrumbList"],
  },
  help: {
    path: "/ho-tro",
    title: "Giao hàng, bảo hành, đổi trả và showroom | Khánh Linh",
    description: "Phí và ngày giao, lắp đặt, bảo hành, đổi trả,",
    image: shopImage,
    facts: [],
  },
  articles: {
    path: "/bai-viet",
    title: "Cẩm nang chọn và giữ đồ nội thất | Khánh Linh",
    description: "Cách đo phòng, chọn kích thước,",
    image: shopImage,
    facts: [],
  },
  "an article": {
    path: `/bai-viet/${article}`,
    title: "Chọn sofa cho phòng nhỏ | Khánh Linh",
    description: "Tóm tắt: Chọn sofa cho phòng nhỏ",
    image: drawn(`bai-viet/${article}`),
    facts: ["Article", "BreadcrumbList"],
  },
}

for (const [name, row] of Object.entries(pages)) {
  test(`${name}: title, description, address, image and facts are all there`, async ({
    page,
  }) => {
    const response = await page.goto(row.path)
    expect(response?.status()).toBe(200)
    expect(response?.request().redirectedFrom()).toBeNull()
    const found = await head(page)
    const address = site + row.path
    expect(found).toMatchObject({
      title: row.title,
      robots: ["index, follow, max-image-preview:large"],
      description: [expect.stringContaining(row.description)],
      canonical: [address],
      languages: {},
      card: ["summary_large_image"],
      og: {
        "og:site_name": "Nội thất Khánh Linh",
        "og:title": row.title,
        "og:description": found.description[0],
        "og:url": address,
        "og:locale": "vi_VN",
        "og:type": row.facts.includes("Article") ? "article" : "website",
        "og:image:width": "1200",
        "og:image:height": "630",
        "og:image:alt": expect.stringMatching(/\S/),
      },
    })

    const image = new URL(found.og["og:image"] ?? "")
    expect(image.origin).toBe(site)
    expect(image.pathname).toMatch(row.image)
    const file = await page.request.get(image.href, { maxRedirects: 0 })
    expect(file.status()).toBe(200)
    expect(file.headers()["content-type"]).toBe("image/jpeg")
    const bytes = await file.body()
    expect(bytes.byteLength).toBeLessThan(maxImageBytes)
    expect(await sharp(bytes).metadata()).toMatchObject({
      format: "jpeg",
      width: 1200,
      height: 630,
    })

    const types = found.facts.map((block) => block["@type"])
    expect(types.filter((type) => type !== "FurnitureStore")).toEqual(row.facts)
    for (const block of found.facts) {
      expect(block["@context"]).toBe("https://schema.org")
      expect(textsIn(block).filter(isSampleValue)).toEqual([])
      expect(JSON.stringify(block)).not.toMatch(/null|undefined|NaN/)
    }
  })
}

test("a query that says nothing stays out of the address of a page", async ({
  page,
}) => {
  await page.goto("/?utm_source=x")
  expect((await head(page)).canonical).toEqual([home])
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

const wordsIn = (address: string, html: string) => ({
  address,
  title: /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? "",
  description:
    /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? "",
})

test("no two pages in the sitemap share a title or a description, and only names typed by staff are long", async ({
  request,
}) => {
  const found = addresses(await (await request.get("/sitemap.xml")).text())
  const opened = await Promise.all(
    found.map(async (address) => {
      const html = await (await request.get(address)).text()
      return wordsIn(address, html)
    })
  )
  const shared = (key: "title" | "description") =>
    opened.filter((one) =>
      opened.some((other) => other !== one && other[key] === one[key])
    )
  expect(shared("title")).toEqual([])
  expect(shared("description")).toEqual([])
  expect(opened.filter(({ description }) => !description)).toEqual([])
  const long = opened.filter(({ title }) => title.length > 60)
  expect(long.map(({ address }) => address).toSorted()).toEqual(
    [`${site}/san-pham/sofa-dai`, `${site}/san-pham/${longName}`].toSorted()
  )
  expect(
    opened.filter(
      ({ address, title }) =>
        address !== home && !title.endsWith(" | Khánh Linh")
    )
  ).toEqual([])
})

const entries = (sitemap: string) =>
  new Map(
    [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(.*?)<\/url>/g)].map(
      ([, address = "", rest = ""]) => [address.slice(site.length), rest]
    )
  )

test("the sitemap dates a page by its last edit and lists its photos", async ({
  page,
  request,
}) => {
  const slug = `ke-co-ngay-${randomUUID().slice(0, 6)}`
  const name = `Kệ Có Ngày ${slug.slice(-6)}`
  await addPlainProduct(slug, name)
  try {
    const read = async () =>
      entries(await (await request.get("/sitemap.xml")).text())
    const before = await read()
    const dated =
      /^<lastmod>\d{4}-\d\d-\d\dT[\d:.]+Z<\/lastmod>(<image:image><image:loc>http[^<]+\.webp<\/image:loc><\/image:image>)+$/
    for (const path of [`/san-pham/${sofa}`, `/bai-viet/${article}`])
      expect(before.get(path), path).toMatch(dated)
    expect(before.get(`/san-pham/${sofa}`)?.match(/<image:loc>/g)).toHaveLength(
      6
    )
    expect(before.get("/theo-phong/phong-khach")).toContain("<image:loc>")
    for (const path of ["/", "/danh-muc", "/danh-muc/sofa", "/ho-tro"])
      expect(before.get(path), path).toBe("")

    await openAs(page, "lan", `/dashboard/products?q=${slug.slice(-6)}`)
    const row = page.getByRole("row").filter({ hasText: name })
    await row.getByRole("textbox").fill("5500000")
    await row.getByRole("button", { name: "Lưu" }).click()
    await expect(page.getByText("Đã cập nhật giá")).toBeVisible()

    const after = await read()
    expect(after.get(`/san-pham/${slug}`)).toMatch(dated)
    expect(after.get(`/san-pham/${slug}`)).not.toBe(
      before.get(`/san-pham/${slug}`)
    )
    for (const path of [
      `/san-pham/${sofa}`,
      `/bai-viet/${article}`,
      ...stools.map((stool) => `/san-pham/${stool.slug}`),
    ])
      expect(after.get(path), path).toBe(before.get(path))
  } finally {
    await setHidden(slug, true)
  }
})

test("a showroom becomes a store for machines once staff type its real address", async ({
  page,
}) => {
  const name = `Showroom Máy ${randomUUID().slice(0, 6)}`
  const storeNames = async () => {
    await page.goto("/ho-tro")
    const { facts } = await head(page)
    return facts.map((block) => block.name)
  }
  const edit = async (item: string) => {
    await page.goto("/dashboard/showrooms")
    await page.getByRole("button", { name: `Việc với “${name}”` }).click()
    await page.getByRole("menuitem", { name: item, exact: true }).click()
  }
  await openAs(page, "lan", "/dashboard/showrooms")
  await page.getByRole("button", { name: "Thêm showroom" }).click()
  const added = page.getByRole("dialog", { name: "Thêm showroom", exact: true })
  await added.getByLabel("Tên showroom").fill(name)
  await added.getByLabel("Địa chỉ").fill("45 Xuân Thủy, Cầu Giấy")
  await added.getByRole("button", { name: "Thêm showroom" }).click()
  await expect(added).toBeHidden()
  try {
    const store = `Nội thất Khánh Linh, ${name}`
    expect(await storeNames()).not.toContain(store)

    await edit("Sửa")
    const edited = page.getByRole("dialog", {
      name: "Sửa showroom",
      exact: true,
    })
    await edited.getByLabel("Địa chỉ").fill("12 Phố Thật, Hà Nội")
    await edited.getByRole("button", { name: "Lưu" }).click()
    await expect(edited).toBeHidden()
    expect(await storeNames()).toContain(store)
    const { facts } = await head(page)
    expect(facts.find((block) => block.name === store)).toMatchObject({
      "@type": "FurnitureStore",
      telephone: "+84900000111",
      address: { streetAddress: "12 Phố Thật, Hà Nội" },
      openingHoursSpecification: { opens: "09:00", closes: "20:30" },
    })
  } finally {
    await edit("Ẩn")
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Ẩn" })
      .click()
    await expect(page.getByRole("alertdialog")).toBeHidden()
  }
})

test("every icon that a page names is there, in the type and size it says", async ({
  page,
}) => {
  await page.goto("/")
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    "content",
    "#ffffff"
  )
  const read = async (path: string) => {
    const response = await page.request.get(path)
    expect(response.status(), path).toBe(200)
    return { type: response.headers()["content-type"], file: response }
  }
  const sizeOf = async (path: string) => {
    const { type, file } = await read(path)
    const { width, height } = await sharp(await file.body()).metadata()
    return `${type} ${width}x${height}`
  }
  const icons = await pairs(page, 'link[rel$="icon"]', "href", "rel")
  expect(icons).toEqual({
    "/favicon.ico": "icon",
    "/icon.svg": "icon",
    "/apple-touch-icon.png": "apple-touch-icon",
  })
  expect((await read("/icon.svg")).type).toContain("image/svg+xml")
  expect(await sizeOf("/apple-touch-icon.png")).toBe("image/png 180x180")
  expect(await sizeOf("/icon-96.png")).toBe("image/png 96x96")

  const ico = await read("/favicon.ico")
  const bytes = await ico.file.body()
  const count = bytes.readUInt16LE(4)
  expect(Array.from({ length: count }, (_, at) => bytes[6 + 16 * at])).toEqual([
    16, 32, 48,
  ])
  expect(
    bytes.equals(
      await (await page.request.get("/dashboard/favicon.ico")).body()
    )
  ).toBe(true)

  const [manifest = ""] = await attributes(page, 'link[rel="manifest"]', "href")
  const shop = await read(manifest ?? "")
  expect(shop.type).toMatch(/manifest\+json|application\/json/)
  const words = await shop.file.json()
  expect(words).toMatchObject({
    name: "Nội thất Khánh Linh",
    short_name: "Khánh Linh",
    display: "browser",
    lang: "vi",
  })
  expect(words.icons).toHaveLength(3)
  for (const { src, sizes, type } of words.icons)
    // oxlint-disable-next-line no-await-in-loop -- a failure names one icon
    expect(await sizeOf(src), src).toBe(`${type} ${sizes}`)
})
