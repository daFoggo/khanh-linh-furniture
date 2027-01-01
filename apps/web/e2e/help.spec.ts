import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { openShop } from "./helpers/own-shop"
import type { OwnShop } from "./helpers/own-shop"
import { seller } from "./helpers/shop"

test.describe.configure({ mode: "default" })

let shop: OwnShop
test.beforeAll(async () => {
  shop = await openShop("helpShop")
  await shop.sql(`insert into faq (question, answer, position, hidden_at) values
    ('Cọc bao nhiêu?', E'Cọc {coc}.\\n\\nĐổi trong {tra} ngày.', 0, null),
    ('Giao xa không?', 'Có, {xa} ngày.', 1, null),
    ('Câu đã ẩn?', 'Không ai thấy.', 2, now())`)
  await shop.sql(`insert into showroom (name, address, position, hidden_at) values
    ('Hà Nội', '1 Phố Thử & Mới', 0, null), ('Huế', '2 Phố Thử', 1, now())`)
})
test.afterAll(() => shop.close())

const main = (page: Page) => page.getByRole("main")
const part = (page: Page, id: string) => main(page).locator(`section#${id}`)
const parts = (page: Page) =>
  page.getByRole("navigation", { name: "Các mục hỗ trợ" }).getByRole("link")
const today = () => {
  const now = new Date(Date.now() + 7 * 3_600_000)
  return `${now.getUTCDate()}/${now.getUTCMonth() + 1}`
}
const closedHours = () => {
  const hour = new Date(Date.now() + 7 * 3_600_000).getUTCHours()
  return hour < 12
    ? ({ opensAt: "22:00", closesAt: "23:00" } as const)
    : ({ opensAt: "0:00", closesAt: "1:00" } as const)
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("every link in the footer and on the page leads to a part that is there", async ({
    page,
  }) => {
    await page.goto(`${shop.origin}/ho-tro`)
    const links = await page
      .locator('a[href^="/ho-tro#"]')
      .evaluateAll((found) =>
        found.map((link) => link.getAttribute("href")?.split("#")[1] ?? "")
      )
    expect(new Set(links).size).toBe(7)
    for (const id of links) {
      // oxlint-disable-next-line no-await-in-loop -- a failure names one part
      await expect(part(page, id), id).toHaveCount(1)
    }
  })

  test("a question opens its answer, with the numbers of the settings", async ({
    page,
  }) => {
    await page.goto(`${shop.origin}/ho-tro`)
    const answers = part(page, "hoi-dap")
    await expect(answers.getByText("Cọc 30%.")).toBeVisible()
    await expect(answers.getByText("Đổi trong 7 ngày.")).toBeVisible()
    await expect(answers.getByText("Có, 5 đến 8 ngày.")).toBeHidden()
    await answers.getByText("Giao xa không?").click()
    await expect(answers.getByText("Có, 5 đến 8 ngày.")).toBeVisible()
    await expect(answers.getByText("Cọc 30%.")).toBeHidden()
    await expect(main(page)).not.toContainText("Câu đã ẩn?")
  })
})

test("the page follows the settings", async ({ page }) => {
  await shop.setPolicy({
    returnDays: 9,
    cityDays: [3, 3],
    farDays: [6, 10],
    shippingFee: 450_000,
    frameWarrantyMonths: 36,
    cutoffHour: 11,
    holidays: ["1/1", "3/2/2099", "4/2/2099"],
  })
  await page.goto(`${shop.origin}/ho-tro`)
  const delivery = part(page, "giao-hang")
  await expect(delivery).toContainText(/3\s*ngày làm việc/)
  await expect(delivery).toContainText(/nhận hàng (thứ|chủ) \S+ \d+\/\d+\./)
  await expect(delivery).toContainText(/6 đến 10\s*ngày làm việc/)
  await expect(delivery).toContainText("cho đơn từ 5.000.000\u00A0₫")
  await expect(delivery).toContainText("phí 450.000\u00A0₫")
  await expect(delivery).toContainText("Chốt từ 11:00")
  await expect(delivery).toContainText("Chủ nhật, 1/1, 3/2/2099 đến 4/2/2099")
  await expect(part(page, "bao-hanh")).toContainText("36 tháng")
  await expect(part(page, "doi-tra")).toContainText("đổi trả trong 9 ngày")
})

test("a showroom says that it is open, closed, or to ask on a day off", async ({
  page,
}) => {
  const showrooms = part(page, "showroom")
  const cases: readonly (readonly [
    { opensAt: string; closesAt: string; holidays?: readonly string[] },
    string,
  ])[] = [
    [{ opensAt: "0:00", closesAt: "23:59" }, "Đang mở cửa"],
    [closedHours(), "Đang đóng cửa"],
    [
      { opensAt: "0:00", closesAt: "23:59", holidays: [today()] },
      "Hôm nay lễ, nhắn shop trước khi ghé",
    ],
  ]
  for (const [policy, shown] of cases) {
    // oxlint-disable-next-line no-await-in-loop -- the settings change between the visits
    await shop.setPolicy({ ...policy, holidays: [...(policy.holidays ?? [])] })
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await page.goto(`${shop.origin}/ho-tro`)
    // oxlint-disable-next-line no-await-in-loop -- one tab opens one page after the other
    await expect(showrooms.locator('[data-slot="status"]')).toHaveText([shown])
  }
  await expect(showrooms).not.toContainText("Huế")
  await expect(
    showrooms.getByRole("link", { name: "Chỉ đường đến showroom Hà Nội" })
  ).toHaveAttribute("href", /&query=1%20Ph%E1%BB%91%20Th%E1%BB%AD%20%26%20/)
})

test("the seller shows what is filled in, and nothing for what is not", async ({
  page,
}) => {
  await page.goto(`${shop.origin}/ho-tro`)
  const about = part(page, "nguoi-ban")
  await expect(about).toContainText("Nội thất Thử Nghiệm")
  await expect(about).not.toContainText("Mã số thuế")
  await shop.sql(
    "update setting set value = $1 where key = 'seller'",
    JSON.stringify({ ...seller, address: "12 Phố Mới", taxCode: "0101234567" })
  )
  await page.reload()
  await expect(about).toContainText("12 Phố Mới")
  await expect(about).toContainText("Mã số thuế: 0101234567")
})

test("a long unbroken word in a question does not overflow the page", async ({
  page,
}) => {
  const word = "w".repeat(100)
  const question = `Hỏi?${word}`
  await shop.sql(
    "insert into faq (question, answer, position, hidden_at) values ($1, $2, -1, null)",
    question,
    `Trả lời ${word}.`
  )
  const openAt = async (viewport: { width: number; height: number }) => {
    await page.setViewportSize(viewport)
    await page.goto(`${shop.origin}/ho-tro`)
    await expect(part(page, "hoi-dap")).toContainText(question)
    return page.evaluate(async () => {
      await document.fonts.ready
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }
    })
  }
  try {
    const narrow = await openAt({ width: 1280, height: 720 })
    expect(narrow.scrollWidth, "1280x720").toBeLessThanOrEqual(
      narrow.innerWidth
    )
    const wide = await openAt({ width: 1440, height: 900 })
    expect(wide.scrollWidth, "1440x900").toBeLessThanOrEqual(wide.innerWidth)
  } finally {
    await shop.sql("delete from faq where question = $1", question)
  }
})

test("a part without anything to say is gone, and so is the way to it", async ({
  page,
}) => {
  await page.goto(`${shop.origin}/ho-tro`)
  await expect(parts(page)).toHaveCount(5)
  await shop.sql("update faq set hidden_at = now()")
  await shop.sql("update showroom set hidden_at = now()")
  await shop.setPolicy({
    frameWarrantyMonths: 0,
    otherWarrantyMonths: 0,
    returnDays: 0,
    shippingFee: 0,
  })
  await page.reload()
  await expect(parts(page)).toHaveText([/Giao hàng$/, /Đổi trả$/])
  for (const id of ["hoi-dap", "showroom", "bao-hanh"]) {
    // oxlint-disable-next-line no-await-in-loop -- a failure names one part
    await expect(part(page, id), id).toHaveCount(0)
  }
  await expect(part(page, "doi-tra")).toContainText("báo ngay khi nhận")
  await expect(part(page, "doi-tra")).not.toContainText("0 ngày")
  await expect(part(page, "giao-hang")).toContainText("Miễn phí giao và lắp.")
})
