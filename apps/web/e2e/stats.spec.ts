import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import { visit, visitDay } from "@workspace/db/schema"

import { setLargeText } from "../../../tooling/large-text"
import { adminUrl } from "./helpers/database"
import { holdRequests } from "./helpers/hold-requests"
import { hidden } from "./helpers/products"
import { recordProblems } from "./helpers/problems"
import { openAs, withMenu } from "./helpers/sign-in"

test.describe.configure({ mode: "default" })

const db = createDb(adminUrl)
const day = 86_400_000
const now = Date.now()
const dayInVietnam = (ago: number) =>
  new Date(now + 7 * 3_600_000 - ago * day).toISOString().slice(0, 10)
const midnight = Date.parse(`${dayInVietnam(0)}T00:00:00+07:00`)

type Row = Partial<typeof visit.$inferInsert> & { at: Date; visitor: bigint }
const add = (...rows: Row[]) =>
  db.insert(visit).values(
    rows.map((row) =>
      Object.assign(
        {
          kind: "view" as const,
          path: "/",
          products: [],
          device: "phone" as const,
        },
        row
      )
    )
  )

async function ids() {
  const { rows } = await db.$client.query<{
    id: number
    name: string
    slug: string
  }>(
    `(select id, name, slug from product where hidden_at is null order by id limit 1)
    union all (select id, name, slug from product where slug = $1)`,
    [hidden]
  )
  const [first, second] = rows
  if (!first || !second) throw new Error("the shop has no products")
  return { first, second }
}

async function addWeek() {
  const { first, second } = await ids()
  const seen = new Date(midnight - 2 * day + 10 * 3_600_000)
  const later = new Date(seen.getTime() + 60_000)
  await add(
    { at: seen, visitor: 1n, source: "Facebook" },
    {
      at: seen,
      visitor: 2n,
      path: `/san-pham/${first.slug}`,
      products: [first.id],
      device: "desktop",
    },
    {
      at: later,
      visitor: 2n,
      kind: "zalo",
      products: [first.id],
      device: "desktop",
    },
    { at: seen, visitor: 3n, kind: "quick", products: [second.id, 999_999] },
    { at: later, visitor: 3n, path: "//evil.example/x" },
    { at: new Date(midnight - 9 * day + 1), visitor: 4n },
    { at: new Date(midnight - 9 * day + 2), visitor: 4n },
    { at: new Date(midnight - 20 * day), visitor: 5n }
  )
  return { first, second }
}

test.beforeEach(() => db.$client.query("truncate visit, visit_day"))
test.afterAll(async () => {
  await db.$client.query("truncate visit, visit_day")
  await db.$client.end()
})

const main = (page: Page) => page.getByRole("main")
const ranges = (page: Page) =>
  page.getByRole("navigation", { name: "Khoảng thời gian" })
const chosen = (page: Page) => ranges(page).locator("[aria-current]")
const card = (page: Page, name: string) =>
  main(page)
    .locator("[data-slot=card]")
    .filter({ has: page.getByRole("heading", { name, exact: true }) })
const table = (page: Page, name: string) => page.getByRole("table", { name })

test("staff open it from the menu and read a week, hidden and deleted products too", async ({
  page,
}) => {
  const problems = recordProblems(page)
  const { first, second } = await addWeek()
  await openAs(page, "lan", "/dashboard")
  await withMenu(page, () =>
    page
      .getByRole("navigation", { name: "Menu chính" })
      .getByRole("link", { name: "Thống kê" })
      .click()
  )
  await expect(page).toHaveURL("/dashboard/stats")
  await expect(page).toHaveTitle(/Thống kê/)
  await expect(chosen(page)).toHaveText(["7 ngày"])

  await expect(card(page, "Khách")).toContainText(
    "3Tăng 200% so với 7 ngày trước đóMột người quay lại ngày khác được đếm lại."
  )
  await expect(card(page, "Lượt xem")).toContainText(
    "3Tăng 50% so với 7 ngày trước đó"
  )
  await expect(card(page, "Hỏi Zalo")).toHaveText("Hỏi Zalo1")

  const steps = card(page, "Từ xem tới hỏi").getByRole("listitem")
  await expect(steps).toHaveText([
    "Vào web3",
    "Xem ít nhất một món267% khách vào web",
    "Hỏi Zalo sau khi xem món150% khách xem món",
  ])

  const products = table(page, "Món được quan tâm").getByRole("row")
  await expect(products).toHaveCount(3)
  await expect(
    products.filter({ hasText: first.name }).getByRole("cell")
  ).toHaveText(["1", "1"])
  await expect(products.getByRole("link", { name: second.name })).toBeVisible()
  await page.getByRole("button", { name: "Hỏi nhiều" }).click()
  await expect(products).toHaveCount(2)
  await expect(products.last()).toContainText(first.name)

  const pages = table(page, "Trang xem nhiều")
  await expect(pages.getByText("Trang chủ")).toBeVisible()
  await expect(
    pages.getByRole("rowheader", { name: first.name, exact: true })
  ).toBeVisible()
  await expect(pages.getByText("//evil.example/x")).toBeVisible()
  await expect(pages.getByRole("link")).toHaveCount(0)
  await expect(table(page, "Nguồn khách").getByRole("rowheader")).toHaveText([
    "Vào thẳng",
    "Facebook",
  ])
  await expect(table(page, "Thiết bị").getByRole("row").nth(1)).toHaveText(
    "Điện thoại267%"
  )
  expect(problems).toEqual([])
})

test("an owner sees it too, and who is not signed in goes to the sign-in", async ({
  page,
}) => {
  await page.goto("/dashboard/stats?range=month")
  await expect(page).toHaveURL(/\/login\?/)
  await openAs(page, "chu", "/dashboard/stats?range=month")
  await expect(chosen(page)).toHaveText(["30 ngày"])
  await expect(main(page)).toContainText("30 ngày qua chưa có khách nào")
})

test("the chart reads out each day, by mouse, by table and by screen reader", async ({
  page,
}) => {
  await addWeek()
  await openAs(page, "lan", "/dashboard/stats")
  const chart = card(page, "Theo ngày")
  const days = chart.getByRole("listitem")
  await expect(days).toHaveCount(7)
  await expect(days.nth(4)).toContainText("3 khách, 3 lượt xem, 1 lượt hỏi")
  await expect(chart).toContainText("Cao nhất:")
  await days.nth(6).hover()
  await expect(chart).not.toContainText("Cao nhất:")
  await expect(chart.getByText("0 khách, 0 lượt xem")).not.toHaveCount(0)
  await chart.getByRole("button", { name: "Hỏi Zalo" }).click()
  await expect(chart.getByRole("button", { name: "Hỏi Zalo" })).toHaveAttribute(
    "aria-pressed",
    "true"
  )
  await chart.getByRole("button", { name: "Xem bảng số" }).press("Enter")
  const rows = table(page, "Theo ngày").getByRole("row")
  await expect(rows).toHaveCount(8)
  await expect(rows.nth(5).getByRole("cell")).toHaveText(["3", "3", "1"])
})

test("today counts from midnight in Vietnam, and 12 months have no percent", async ({
  page,
}) => {
  await add(
    { at: new Date(midnight), visitor: 1n },
    { at: new Date(midnight - 1), visitor: 2n }
  )
  await openAs(page, "lan", "/dashboard/stats?range=today")
  await expect(card(page, "Khách")).toContainText("Khách1")
  await expect(
    card(page, "Theo giờ").getByRole("listitem").first()
  ).toContainText("0h đến 1h: 1 khách")
  await ranges(page).getByRole("link", { name: "12 tháng" }).click()
  await expect(page).toHaveURL("/dashboard/stats?range=year")
  await expect(chosen(page)).toHaveText(["12 tháng"])
  await expect(card(page, "Khách")).toContainText("Khách2")
  await expect(card(page, "Theo tháng").getByRole("listitem")).toHaveCount(12)
  await expect(main(page)).not.toContainText("so với")
  await page.goBack()
  await expect(chosen(page)).toHaveText(["Hôm nay"])
  await expect(card(page, "Khách")).toContainText("Khách1")
})

test("a list of the shop is told apart by its kind, and there is no percent while counting is new", async ({
  page,
}) => {
  const at = new Date(midnight - 8 * day)
  await add(
    { at, visitor: 1n },
    { at: new Date(midnight), visitor: 2n, path: "/danh-muc/sofa" }
  )
  await openAs(page, "lan", "/dashboard/stats")
  await expect(
    table(page, "Trang xem nhiều").getByRole("rowheader", {
      name: "Sofa Loại hàng",
      exact: true,
    })
  ).toBeVisible()
  await expect(card(page, "Khách")).toContainText("Khách1")
  await expect(main(page)).not.toContainText("so với")
})

test("who is watching counts again every 30 seconds", async ({ page }) => {
  await page.clock.install()
  await openAs(page, "lan", "/dashboard/stats")
  await expect(main(page)).toContainText("Chưa có ai đang xem")
  await expect(main(page)).toContainText("7 ngày qua chưa có khách nào")
  await add(
    { at: new Date(), visitor: 1n },
    { at: new Date(), visitor: 2n },
    { at: new Date(Date.now() - 6 * 60_000), visitor: 3n }
  )
  await page.clock.runFor(31_000)
  await expect(main(page)).toContainText("2 người đang xem")
})

test("a slow or failed range leaves the old one readable, and can be tried again", async ({
  page,
}) => {
  await addWeek()
  await openAs(page, "lan", "/dashboard/stats")
  await expect(card(page, "Khách")).toContainText("Khách3")
  const release = await holdRequests(page, /_serverFn.*year/)
  await ranges(page).getByRole("link", { name: "12 tháng" }).click()
  await expect(chosen(page)).toHaveText(["12 tháng"])
  await expect(page.getByText("Đang đọc số của 12 tháng…")).toBeVisible()
  await expect(card(page, "Khách")).toContainText("Khách3")
  release()
  await expect(card(page, "Khách")).toContainText("Khách5")
  await expect(page.getByText(/Đang đọc số/)).toHaveCount(0)

  await page.route(/_serverFn.*month/, (route) => route.abort())
  await ranges(page).getByRole("link", { name: "30 ngày" }).click()
  const alert = page.getByRole("alert")
  await expect(alert).toContainText(
    "Chưa đọc được số của 30 ngày. Bên dưới vẫn là số của 12 tháng."
  )
  await expect(card(page, "Khách")).toContainText("Khách5")
  await expect(card(page, "Theo tháng")).toBeVisible()
  await page.unroute(/_serverFn.*month/)
  await alert.getByRole("button", { name: "Thử lại" }).click()
  await expect(card(page, "Theo ngày")).toBeVisible()
  await expect(alert).toHaveCount(0)
})

test("a day that reached the limit says that numbers are missing", async ({
  page,
}) => {
  await db.$client.query(
    "insert into visit (at, visitor, kind, path, products, device) select $1, 1, 'view', '/', '{}', 'phone' from generate_series(1, 50000)",
    [new Date(midnight)]
  )
  await openAs(page, "lan", "/dashboard/stats")
  await expect(page.getByRole("note")).toContainText(
    "Hôm nay đã chạm giới hạn, số liệu thiếu"
  )
  await expect(card(page, "Lượt xem")).toContainText("50.000")
})

test("the largest numbers and the longest names fit from 320 px on", async ({
  page,
}) => {
  const { first } = await addWeek()
  await add({
    at: new Date(midnight),
    visitor: 9n,
    path: `/san-pham/${"x".repeat(480)}`,
    source: "y".repeat(100),
  })
  const days = Array.from({ length: 300 }, (_, ago) => dayInVietnam(ago + 20))
  const counts = { visitors: 49_999, views: 50_000, asks: 12_345 }
  await db.insert(visitDay).values(
    days.flatMap((one) => [
      { day: one, part: "total" as const, key: "", ...counts },
      { day: one, part: "product" as const, key: String(first.id), ...counts },
    ])
  )
  await openAs(page, "lan", "/dashboard/stats?range=year")
  await expect(card(page, "Khách")).toContainText("14.999.7")
  const tooWide = () =>
    page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
  for (const width of [320, 390, 768, 1280, 1920]) {
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    await page.setViewportSize({ width, height: 800 })
    // oxlint-disable-next-line no-await-in-loop -- one tab takes one width after the other
    expect(await tooWide(), `${width}`).toBe(0)
  }
  await setLargeText(page)
  await page.setViewportSize({ width: 390, height: 800 })
  expect(await tooWide(), "large text").toBe(0)
})
