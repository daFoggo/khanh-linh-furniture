import { expect, test } from "@playwright/test"
import type { Page } from "@playwright/test"

import { settings } from "./helpers/shop"
import { openAs } from "./helpers/sign-in"

const invalid = "Giá trị này không được chấp nhận. Hãy thử giá trị khác."
const outOfOrder = "Ngày kết thúc không được trước ngày bắt đầu."

const messageAt = (page: Page, field: string) =>
  page
    .getByLabel(field, { exact: true })
    .locator('xpath=ancestor::*[.//*[@data-slot="field-error"]][1]')
    .locator("[data-slot=field-error]")

test("each setting refuses a wrong value at its own field, and saves nothing", async ({
  page,
}) => {
  const policy = [
    ["Phần trăm đặt cọc (%)", "101", invalid],
    ["Miễn phí giao từ (đồng)", "-1", invalid],
    ["Phí giao hàng (đồng)", "-1", invalid],
    ["Giao nội thành từ (ngày)", "9", outOfOrder],
    ["Giao tỉnh xa đến (ngày)", "366", invalid],
    ["Giờ chốt đơn trong ngày (0–23)", "24", invalid],
    ["Bảo hành khung (tháng)", "366", invalid],
    ["Bảo hành phần khác (tháng)", "366", invalid],
    ["Số ngày đổi trả", "366", invalid],
    ["Giờ mở cửa", "24:00", invalid],
    ["Giờ đóng cửa", "20h", invalid],
    [
      "Ngày nghỉ (mỗi dòng hoặc cách nhau dấu phẩy)",
      "31/4",
      "Ngày nghỉ phải có dạng dd/mm hoặc dd/mm/yyyy hợp lệ.",
    ],
  ] as const
  const seller = [
    ["Tên người bán / cửa hàng", "", "Hãy điền ô này"],
    ["Mã số thuế", "1".repeat(201), invalid],
    ["Địa chỉ kinh doanh", "K".repeat(201), invalid],
    ["Số điện thoại", "0900", invalid],
    ["Email liên hệ", "chao@", "Nhập địa chỉ email hợp lệ"],
    ["Số Zalo", "0900 000 222", invalid],
  ] as const
  const legal = [
    ["Chính sách bảo mật", "", "Hãy điền ô này"],
    ["Chính sách giải quyết khiếu nại", "", "Hãy điền ô này"],
  ] as const

  await openAs(page, "chu", "/dashboard/settings")
  for (const [button, rows] of [
    ["Lưu chính sách", policy],
    ["Lưu thông tin", seller],
    ["Lưu pháp lý", legal],
  ] as const) {
    for (const [field, wrong] of rows) {
      // oxlint-disable-next-line no-await-in-loop -- one person fills one field after another
      await page.getByLabel(field, { exact: true }).fill(wrong)
    }
    // oxlint-disable-next-line no-await-in-loop -- one card after another
    await page.getByRole("button", { name: button }).click()
    for (const [field, wrong, message] of rows) {
      const input = page.getByLabel(field, { exact: true })
      // oxlint-disable-next-line no-await-in-loop -- names the field that fails
      await expect(messageAt(page, field), field).toHaveText(message)
      // oxlint-disable-next-line no-await-in-loop -- names the field that fails
      await expect(input, field).toHaveAttribute("aria-invalid", "true")
      // oxlint-disable-next-line no-await-in-loop -- names the field that fails
      await expect(input, field).toHaveValue(wrong)
    }
  }

  await page.reload()
  await expect(page.getByLabel("Phần trăm đặt cọc (%)")).toHaveValue(
    String(settings.policy.depositPercent)
  )
  await expect(page.getByLabel("Số Zalo")).toHaveValue(settings.seller.zalo)
  await expect(page.getByLabel("Chính sách bảo mật")).toHaveValue(
    settings.legal.privacy
  )
})
