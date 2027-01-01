import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"
import { visit } from "@workspace/db/schema"
import { startSession } from "@workspace/db/sessions"
import { checkSignIn, createUser } from "@workspace/db/users"

import { openShop } from "./helpers/own-shop"
import type { OwnShop } from "./helpers/own-shop"
import { recordProblems } from "./helpers/problems"

test.describe.configure({ mode: "default" })

let shop: OwnShop
test.beforeAll(async () => {
  shop = await openShop("visitsShop")
  await shop.fillRoom("phong-khach", ["sofa-vang", "ban-tron"], ["den-xanh"])
})
test.afterAll(() => shop.close())

test.beforeEach(async ({ context }) => {
  await shop.sql("truncate visit")
  await context.route("https://zalo.me/**", (route) =>
    route.fulfill({ body: "Zalo" })
  )
})

const looksLikeAPerson = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => false })
  })
const open = (page: Page, path: string, referer?: string) =>
  page.goto(`${shop.origin}${path}`, {
    waitUntil: "networkidle",
    ...(referer && { referer }),
  })
const heading = (page: Page) => page.getByRole("heading", { level: 1 })

async function rows() {
  const { rows: products } = await shop.db.$client.query<{
    id: number
    slug: string
  }>("select id, slug from product")
  const found = await shop.db.select().from(visit).orderBy(visit.at)
  return found.map(
    (row) =>
      `${row.kind} ${row.path} ${row.products
        .map((id) => products.find((product) => product.id === id)?.slug)
        .join()}`
  )
}
const expectRows = (wanted: string[]) => expect.poll(rows).toEqual(wanted)

async function press(
  page: Page,
  name: string | RegExp,
  area = page.locator("body")
) {
  const opened = page.waitForEvent("popup")
  await area.getByRole("link", { name }).first().click()
  await (await opened).close()
}

test.describe("a visitor", () => {
  test.beforeEach(({ page }) => looksLikeAPerson(page))

  test("counts once for each page, also back and forward, and not for filters, parts or pages loaded early", async ({
    page,
    context,
  }) => {
    await open(
      page,
      "/danh-muc/ban?utm_source=fanpage&utm_campaign=tet",
      "https://www.facebook.com/"
    )
    await expectRows(["view /danh-muc/ban "])
    const preloaded = page.waitForResponse(/_serverFn/)
    await page.getByRole("link", { name: "Bàn Tròn" }).first().hover()
    await preloaded
    await page.getByRole("link", { name: "Bàn Tròn" }).first().click()
    await expect(heading(page)).toHaveText("Bàn Tròn")
    await page.goBack()
    await expect(heading(page)).not.toHaveText("Bàn Tròn")
    await page.goForward()
    await expect(heading(page)).toHaveText("Bàn Tròn")
    const wanted = [
      "view /danh-muc/ban ",
      "view /san-pham/ban-tron ban-tron",
      "view /danh-muc/ban ",
      "view /san-pham/ban-tron ban-tron",
    ]
    await expectRows(wanted)

    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Quyền riêng tư" })
      .click()
    await expect(page).toHaveURL(/#quyen-rieng-tu$/)
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Khiếu nại" })
      .click()
    await expect(page).toHaveURL(/#khieu-nai$/)
    await expectRows([...wanted, "view /ho-tro "])

    const found = await shop.db.select().from(visit).orderBy(visit.at)
    expect(found[0]).toMatchObject({
      source: "Facebook",
      utmSource: "fanpage",
      utmCampaign: "tet",
      device: "desktop",
    })
    for (const { source, utmSource, utmCampaign } of found.slice(1))
      expect([source, utmSource, utmCampaign]).toEqual([null, null, null])
    expect(new Set(found.map(({ visitor }) => visitor)).size).toBe(1)
    expect(await context.cookies()).toEqual([])
  })

  test("sorting and searching again is the same page", async ({ page }) => {
    await open(page, "/tim-kiem?q=sofa")
    await expectRows(["view /tim-kiem "])
    await page
      .getByRole("combobox", { name: "Sắp xếp" })
      .selectOption("gia-giam")
    await expect(page).toHaveURL(/xep=gia-giam/)
    await page.getByRole("searchbox").first().fill("sofa vàng")
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/q=sofa(\+|%20)v/)
    await page.getByRole("link", { name: "Hỗ trợ" }).first().click()
    await expect(page).toHaveURL(/ho-tro/)
    await expectRows(["view /tim-kiem ", "view /ho-tro "])
  })

  test("asks about what the message names, once for each press", async ({
    page,
  }) => {
    await open(page, "/san-pham/ban-tron")
    await press(page, "Hỏi qua Zalo", page.getByRole("main"))
    await press(page, /Zalo/, page.getByRole("contentinfo"))
    await press(page, /Zalo/, page.getByRole("banner"))
    await page.getByRole("button", { name: "Thêm vào giỏ" }).first().click()
    const product = "view /san-pham/ban-tron ban-tron"
    const asked = [
      product,
      "zalo /san-pham/ban-tron ban-tron",
      "zalo /san-pham/ban-tron ",
      "zalo /san-pham/ban-tron ",
    ]
    await expectRows(asked)

    await open(page, "/theo-phong/phong-khach")
    await press(page, "Hỏi cả 2 món qua Zalo")
    await page
      .getByRole("button", { name: "Xem nhanh Đèn Xanh", exact: true })
      .click()
    const view = page.getByRole("dialog", { name: "Đèn Xanh" })
    await press(page, "Hỏi qua Zalo", view)
    await view.getByRole("button", { name: "Thêm vào giỏ" }).click()
    await page.keyboard.press("Escape")
    await page
      .getByRole("banner")
      .getByRole("button", { name: "Giỏ hàng, 2 món" })
      .click()
    await press(page, "Gửi giỏ hàng qua Zalo")
    const room = "/theo-phong/phong-khach"
    await expectRows([
      ...asked,
      `view ${room} `,
      `zalo ${room} sofa-vang,ban-tron`,
      "quick /san-pham/den-xanh den-xanh",
      `zalo ${room} den-xanh`,
      `zalo ${room} den-xanh,ban-tron`,
    ])
  })

  test("who leaves right after the press is still counted", async ({
    page,
  }) => {
    await open(page, "/san-pham/ban-tron")
    await page
      .getByRole("main")
      .getByRole("link", { name: "Hỏi qua Zalo" })
      .first()
      .click()
    await page.close()
    await expectRows([
      "view /san-pham/ban-tron ban-tron",
      "zalo /san-pham/ban-tron ban-tron",
    ])
  })

  test("a page that the browser opened early counts when it is shown", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Object.defineProperty(document, "prerendering", {
        value: true,
        configurable: true,
      })
    })
    await open(page, "/")
    expect(await rows()).toEqual([])
    await page.evaluate(() => {
      Object.defineProperty(document, "prerendering", { value: false })
      document.dispatchEvent(new Event("prerenderingchange"))
    })
    await expectRows(["view / "])
  })

  test("a blocked counter changes nothing on the page", async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.route("**/api/visit", (route) => route.abort())
    await open(page, "/danh-muc/ban")
    await page.getByRole("link", { name: "Bàn Tròn" }).first().click()
    await expect(heading(page)).toHaveText("Bàn Tròn")
    await press(page, "Hỏi qua Zalo", page.getByRole("main"))
    expect(errors).toEqual([])
    expect(await rows()).toEqual([])
  })

  test("a browser without beacons opens a quick look and Zalo as before", async ({
    page,
  }) => {
    const errors: string[] = []
    page.on("pageerror", (error) => errors.push(error.message))
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, "sendBeacon")
    })
    await open(page, "/theo-phong/phong-khach")
    await page
      .getByRole("button", { name: "Xem nhanh Đèn Xanh", exact: true })
      .click()
    const view = page.getByRole("dialog", { name: "Đèn Xanh" })
    await press(page, "Hỏi qua Zalo", view)
    await expect(view).toBeVisible()
    await expect(page).toHaveURL(/phong-khach$/)
    expect(errors).toEqual([])
    expect(await rows()).toEqual([])
  })

  test("Zalo opened with the middle button counts, its menu does not", async ({
    page,
  }) => {
    await open(page, "/san-pham/ban-tron")
    const ask = page
      .getByRole("main")
      .getByRole("link", { name: "Hỏi qua Zalo" })
      .first()
    await ask.click({ button: "right" })
    await ask.dispatchEvent("auxclick", { button: 1, bubbles: true })
    await expectRows([
      "view /san-pham/ban-tron ban-tron",
      "zalo /san-pham/ban-tron ban-tron",
    ])
  })

  test("somebody signed in is not counted", async ({ page, context }) => {
    const email = "lan@example.test"
    await createUser(shop.db, {
      name: "lan",
      email,
      role: "staff",
      password: "password",
    })
    const person = await checkSignIn(shop.db, email, "password")
    const token = person && (await startSession(shop.db, person))
    if (!token) throw new Error("no session")
    await context.addCookies([
      { name: "session", value: token, url: shop.origin },
    ])
    const answered = page.waitForResponse("**/api/visit")
    await open(page, "/")
    expect((await answered).status()).toBe(204)
    expect(await rows()).toEqual([])
  })
})

test("a browser that a machine drives sends nothing", async ({ page }) => {
  const problems = recordProblems(page)
  const sent: string[] = []
  page.on("request", (request) => sent.push(new URL(request.url()).pathname))
  await open(page, "/san-pham/ban-tron")
  await press(page, "Hỏi qua Zalo", page.getByRole("main"))
  expect(sent).toContain("/san-pham/ban-tron")
  expect(sent).not.toContain("/api/visit")
  expect(await rows()).toEqual([])
  expect(problems).toEqual([])
})
