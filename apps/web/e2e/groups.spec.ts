import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"

import { openAs } from "./helpers/sign-in"

const colourOf = (part: Locator) =>
  part.evaluate((element) => getComputedStyle(element).color)

const openWindow = (add: string) => async (page: Page) => {
  await page.getByRole("button", { name: add }).click()
  const form = page.getByRole("dialog", { name: add })
  await expect(form).toBeVisible()
  return form
}

const forms = [
  {
    path: "/dashboard/products/new",
    open: async (page: Page) => {
      await page.getByRole("button", { name: "Thêm thông số" }).click()
      await page.getByRole("button", { name: "Thêm màu" }).click()
      await page.getByLabel("Tên màu").fill("Gụ")
      await page.getByLabel("Tên cỡ").fill("1m8")
      await page.getByRole("button", { name: "Mở bảng giá chi tiết" }).click()
      return page.getByRole("main")
    },
    groups: [
      "Sản phẩm",
      "Hiển thị trên web",
      "Thông số tự do",
      "Thông số 1",
      "Màu sắc",
      "Màu 1",
      "Kích cỡ",
      "Cỡ 1",
      "Bảng giá và tình trạng theo màu & cỡ",
      "Gụ · 1m8",
      "Ảnh sản phẩm",
    ],
    refused: {
      send: "Lưu nháp",
      wrong: "Thông số tự do",
      right: "Màu sắc",
    },
  },
  {
    path: "/dashboard/promotions",
    open: openWindow("Thêm đợt giảm giá"),
    groups: ["Món áp dụng"],
  },
  {
    path: "/dashboard/rooms",
    open: openWindow("Thêm phòng"),
    groups: ["Ảnh phòng", "Món trong phòng"],
    refused: {
      send: "Thêm phòng",
      wrong: "Ảnh phòng",
      right: "Món trong phòng",
    },
  },
]

for (const { path, open, groups, refused } of forms) {
  test(`each group of the form on ${path} says its name${refused ? ", and only the title of a wrong group turns red" : ""}`, async ({
    page,
  }) => {
    await openAs(page, "lan", path)
    const form = await open(page)
    const sets = form.locator("fieldset")
    await expect(sets).toHaveCount(groups.length)
    for (const [place, name] of groups.entries()) {
      // oxlint-disable-next-line no-await-in-loop -- names the group that fails
      await expect(sets.nth(place)).toHaveAccessibleName(name)
    }
    if (!refused) return

    const title = (name: string) =>
      form.locator("legend").getByText(name, { exact: true })
    const quiet = await colourOf(title(refused.wrong))
    await form.getByRole("button", { name: refused.send, exact: true }).click()
    const error = form
      .getByRole("group", { name: refused.wrong, exact: true })
      .locator("[data-slot=field-error]")
    await expect(error).toBeVisible()
    const red = await colourOf(error)
    expect(red).not.toBe(quiet)
    expect(await colourOf(title(refused.wrong))).toBe(red)
    expect(await colourOf(title(refused.right))).toBe(quiet)
  })
}

test("each form of the settings says its name", async ({ page }) => {
  await openAs(page, "chu", "/dashboard/settings")
  for (const name of [
    "Chính sách và giao hàng",
    "Thông tin người bán",
    "Pháp lý và khiếu nại",
  ]) {
    // oxlint-disable-next-line no-await-in-loop -- names the form that fails
    await expect(page.getByRole("form", { name, exact: true })).toBeVisible()
  }
})
