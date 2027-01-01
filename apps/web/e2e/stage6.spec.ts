import { randomUUID } from "node:crypto"
import { join } from "node:path"

import { expect, test } from "@playwright/test"
import { createDb } from "@workspace/db/client"

import { adminUrl } from "./helpers/database"
import { openAs } from "./helpers/sign-in"
import { settings as initialSettings } from "./helpers/shop"

const admin = createDb(adminUrl)
const tag = () => randomUUID().slice(0, 6)
const roomPhotoPath = join(
  import.meta.dirname,
  "../../../prototype/design/img/s-phong-khach-xanh.webp"
)

async function deletePromotionByName(name: string) {
  const found = await admin.$client.query<{ id: number }>(
    "select id from promotion where name = $1",
    [name]
  )
  const ids = found.rows.map((row) => row.id)
  if (ids.length === 0) return
  await admin.$client.query(
    "delete from promotion_product where promotion_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from revision where entity = 'promotion' and entity_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query("delete from promotion where id = any($1::int[])", [
    ids,
  ])
}

async function deleteShowroomByNames(names: string[]) {
  const found = await admin.$client.query<{ id: number }>(
    "select id from showroom where name = any($1::text[])",
    [names]
  )
  const ids = found.rows.map((row) => row.id)
  if (ids.length === 0) return
  await admin.$client.query(
    "delete from revision where entity = 'showroom' and entity_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query("delete from showroom where id = any($1::int[])", [
    ids,
  ])
}

async function deleteRoomBySlug(slug: string) {
  const found = await admin.$client.query<{ id: number }>(
    "select id from room where slug = $1",
    [slug]
  )
  const ids = found.rows.map((row) => row.id)
  if (ids.length === 0) return
  await admin.$client.query(
    "delete from room_product where room_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query(
    "delete from revision where entity = 'room' and entity_id = any($1::int[])",
    [ids]
  )
  await admin.$client.query("delete from room where id = any($1::int[])", [ids])
}

test("staff discounts 12 products in a promotion, verifies storefront prices, and stops immediately on hide", async ({
  page,
}) => {
  const name = `Đợt giảm 12 món ${tag()}`
  try {
    await openAs(page, "lan", "/dashboard/promotions")
    await page.getByRole("button", { name: "Thêm đợt giảm giá" }).click()
    const dialog = page.getByRole("dialog", {
      name: "Thêm đợt giảm giá",
      exact: true,
    })
    await expect(dialog).toBeVisible()

    await dialog.getByLabel("Tên đợt").fill(name)
    await dialog.getByLabel("Mức giảm (%)").fill("20")
    await dialog.getByLabel("Tìm món theo tên, mã hoặc loại").fill("Đôn ")

    const checkboxes = dialog.getByRole("checkbox")
    await expect(checkboxes.nth(11)).toBeVisible()
    const clicks = Array.from({ length: 12 }, (_, index) => index)
    for (const index of clicks) {
      // oxlint-disable-next-line no-await-in-loop -- sequential UI checkbox clicks
      await checkboxes.nth(index).click()
    }
    await expect(dialog.getByText("Đã chọn 12 món")).toBeVisible()

    await dialog.getByRole("button", { name: "Thêm đợt giảm giá" }).click()
    await expect(dialog).toBeHidden()
    await expect(page.getByRole("row").filter({ hasText: name })).toContainText(
      "12 món"
    )

    await page.goto("/danh-muc/dang-giam")
    await expect(page.getByText("Đôn 1", { exact: true }).first()).toBeVisible()

    await page.goto("/san-pham/don-1")
    await expect(page.getByText(/800\.000/).first()).toBeVisible()
    await expect(page.getByText(/1\.000\.000/).first()).toBeVisible()

    await page.goto("/dashboard/promotions")
    await page.getByRole("button", { name: `Việc với “${name}”` }).click()
    await page.getByRole("menuitem", { name: "Ẩn", exact: true }).click()
    const confirm = page.getByRole("alertdialog")
    await confirm.getByRole("button", { name: "Ẩn" }).click()
    await expect(confirm).toBeHidden()
    await expect(page.getByRole("row").filter({ hasText: name })).toContainText(
      "Đã ẩn"
    )

    await page.goto("/san-pham/don-1")
    await expect(page.getByText(/1\.000\.000/).first()).toBeVisible()
    await expect(page.getByText(/800\.000/)).toHaveCount(0)
  } finally {
    await deletePromotionByName(name)
  }
})

test("settings are owner-only, propagate returnDays to product and help pages, and restore from history", async ({
  page,
}) => {
  try {
    await openAs(page, "lan", "/dashboard/")
    await expect(
      page.getByRole("navigation").getByRole("link", { name: "Cài đặt" })
    ).toHaveCount(0)
    const denied = await page.goto("/dashboard/settings")
    expect(denied?.status()).toBe(403)

    await page.context().clearCookies()
    await openAs(page, "chu", "/dashboard/settings")
    const returnInput = page.getByLabel("Số ngày đổi trả")
    const savePolicy = page.getByRole("button", { name: "Lưu chính sách" })

    await returnInput.fill("19")
    await savePolicy.click()
    await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()

    await page.goto("/san-pham/sofa-vang")
    await expect(page.getByText(/19 ngày/).first()).toBeVisible()
    await page.goto("/ho-tro")
    await expect(page.getByText(/19 ngày/).first()).toBeVisible()

    await page.goto("/dashboard/settings")
    await returnInput.fill("25")
    await savePolicy.click()
    await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()

    await page.getByRole("button", { name: "Lịch sử" }).first().click()
    const historyDialog = page.getByRole("dialog", {
      name: /Lịch sử của “Chính sách và giao hàng”/,
    })
    await expect(historyDialog).toBeVisible()
    const items = historyDialog.getByRole("listitem")
    await expect(items).toHaveCount(2)
    await items.nth(1).getByRole("button", { name: "Xem" }).click()
    await expect(items.nth(1)).toContainText("Số ngày đổi trả: 19")
    await historyDialog.getByRole("button", { name: "Khôi phục" }).click()
    await expect(historyDialog).toBeHidden()

    await page.goto("/ho-tro")
    await expect(page.getByText(/19 ngày/).first()).toBeVisible()

    await page.goto("/dashboard/settings")
    await returnInput.fill("31")
    await admin.$client.query(
      "update setting set value = jsonb_set(value, '{returnDays}', '21'::jsonb), version = version + 1 where key = 'policy'"
    )
    await savePolicy.click()
    await expect(page.getByText("Người khác vừa sửa mục này.")).toBeVisible()
    await expect(returnInput).toHaveValue("31")
    await page.getByRole("button", { name: "Xem bản mới" }).click()
    const newer = page.getByRole("region", { name: "Bản mới" })
    await expect(newer).toContainText("Số ngày đổi trả: 21")
    await expect(returnInput).toHaveValue("31")
    await savePolicy.click()
    await expect(page.getByText("Đã lưu thay đổi")).toBeVisible()
  } finally {
    await admin.$client.query(
      "update setting set value = $1::jsonb, version = 1 where key = 'policy'",
      [JSON.stringify(initialSettings.policy)]
    )
    await admin.$client.query(
      "delete from revision where entity = 'setting' and entity_id = (select id from setting where key = 'policy')"
    )
  }
})

test("staff manages showroom and room lifecycles with storefront updates and 404 on hidden rooms", async ({
  page,
}) => {
  const id = tag()
  const initialShowroom = `Showroom Thử ${id}`
  const editedShowroom = `Showroom Sửa ${id}`
  const roomName = `Phòng Thử ${id}`
  const roomSlug = `phong-thu-${id}`

  try {
    await openAs(page, "lan", "/dashboard/showrooms")
    await page.getByRole("button", { name: "Thêm showroom" }).click()
    const showroomDialog = page.getByRole("dialog", {
      name: "Thêm showroom",
      exact: true,
    })
    await showroomDialog.getByLabel("Tên showroom").fill(initialShowroom)
    await showroomDialog
      .getByLabel("Địa chỉ")
      .fill("99 Đường Thử, Quận 1, TP.HCM")
    await showroomDialog.getByRole("button", { name: "Thêm showroom" }).click()
    await expect(showroomDialog).toBeHidden()

    await page.goto("/ho-tro")
    await expect(page.getByText(initialShowroom)).toBeVisible()

    await page.goto("/dashboard/showrooms")
    await page
      .getByRole("button", { name: `Việc với “${initialShowroom}”` })
      .click()
    await page.getByRole("menuitem", { name: "Sửa", exact: true }).click()
    const editShowroom = page.getByRole("dialog", {
      name: "Sửa showroom",
      exact: true,
    })
    await editShowroom.getByLabel("Tên showroom").fill(editedShowroom)
    await editShowroom.getByRole("button", { name: "Lưu" }).click()
    await expect(editShowroom).toBeHidden()

    await page
      .getByRole("button", { name: `Việc với “${editedShowroom}”` })
      .click()
    await page.getByRole("menuitem", { name: "Ẩn", exact: true }).click()
    const confirmHideShowroom = page.getByRole("alertdialog")
    await confirmHideShowroom.getByRole("button", { name: "Ẩn" }).click()
    await expect(confirmHideShowroom).toBeHidden()

    await page.goto("/ho-tro")
    await expect(page.getByText(editedShowroom)).toHaveCount(0)

    await page.goto("/dashboard/showrooms")
    await page
      .getByRole("button", { name: `Việc với “${editedShowroom}”` })
      .click()
    await page.getByRole("menuitem", { name: "Lịch sử", exact: true }).click()
    const showroomHistory = page.getByRole("dialog", {
      name: new RegExp(`Lịch sử của “${editedShowroom}”`),
    })
    const versions = showroomHistory.getByRole("listitem")
    await expect(versions).toHaveCount(3)
    await versions.last().getByRole("button", { name: "Xem" }).click()
    await expect(versions.last()).toContainText(initialShowroom)
    await showroomHistory.getByRole("button", { name: "Khôi phục" }).click()
    await expect(showroomHistory).toBeHidden()
    await expect(
      page.getByRole("row").filter({ hasText: initialShowroom })
    ).toContainText("Đang ẩn")

    await page.goto("/dashboard/rooms")
    await page.getByRole("button", { name: "Thêm phòng" }).click()
    const roomDialog = page.getByRole("dialog", {
      name: "Thêm phòng",
      exact: true,
    })
    await roomDialog.getByLabel("Tên phòng").fill(roomName)
    await expect(roomDialog.getByLabel("Đường dẫn (slug)")).toHaveValue(
      roomSlug
    )
    await roomDialog.locator('input[type="file"]').setInputFiles(roomPhotoPath)
    await expect(roomDialog.locator("img")).toBeVisible()
    await roomDialog.getByLabel("Chữ thay ảnh").fill("Ảnh phòng thử nghiệm")
    await roomDialog.getByRole("button", { name: "Thêm món" }).first().click()
    await roomDialog.getByRole("button", { name: "Thêm phòng" }).click()
    await expect(roomDialog).toBeHidden()
    await expect(
      page.getByRole("row").filter({ hasText: roomName })
    ).toContainText("1 trong ảnh")

    const roomResponse = await page.goto(`/theo-phong/${roomSlug}`)
    expect(roomResponse?.status()).toBe(200)
    await expect(page.getByRole("heading", { name: roomName })).toBeVisible()

    await page.goto("/dashboard/rooms")
    await page.getByRole("button", { name: `Việc với “${roomName}”` }).click()
    await page.getByRole("menuitem", { name: "Lịch sử", exact: true }).click()
    const roomHistory = page.getByRole("dialog", {
      name: new RegExp(`Lịch sử của “${roomName}”`),
    })
    await roomHistory.getByRole("button", { name: "Xem" }).click()
    await expect(roomHistory).toContainText(/×\s*\d+\s*px/)
    await page.keyboard.press("Escape")
    await expect(roomHistory).toBeHidden()

    await page.getByRole("button", { name: `Việc với “${roomName}”` }).click()
    await page.getByRole("menuitem", { name: "Ẩn", exact: true }).click()
    const confirmHideRoom = page.getByRole("alertdialog")
    await confirmHideRoom.getByRole("button", { name: "Ẩn" }).click()
    await expect(confirmHideRoom).toBeHidden()

    const hiddenRoom = await page.goto(`/theo-phong/${roomSlug}`)
    expect(hiddenRoom?.status()).toBe(404)
  } finally {
    await deleteShowroomByNames([initialShowroom, editedShowroom])
    await deleteRoomBySlug(roomSlug)
  }
})

test("mobile drawer footer buttons stay fully inside the 390x844 viewport once settled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openAs(page, "lan", "/dashboard/promotions")

  await page.getByRole("button", { name: "Thêm đợt giảm giá" }).click()
  const promoDialog = page.getByRole("dialog", {
    name: "Thêm đợt giảm giá",
    exact: true,
  })
  await expect(promoDialog).toBeVisible()
  const promoCancel = promoDialog.getByRole("button", { name: "Hủy" })
  const promoSubmit = promoDialog.getByRole("button", {
    name: "Thêm đợt giảm giá",
  })
  await expect(promoCancel).toBeInViewport()
  await expect(promoSubmit).toBeInViewport()
  await expect
    .poll(async () => {
      const box = await promoCancel.boundingBox()
      return box ? box.y + box.height : 999
    })
    .toBeLessThanOrEqual(844)
  await expect
    .poll(async () => {
      const box = await promoSubmit.boundingBox()
      return box ? box.y + box.height : 999
    })
    .toBeLessThanOrEqual(844)
  await page.keyboard.press("Escape")
  await expect(promoDialog).toBeHidden()

  await page.goto("/dashboard/rooms")
  await page.getByRole("button", { name: "Thêm phòng" }).click()
  const roomDialog = page.getByRole("dialog", {
    name: "Thêm phòng",
    exact: true,
  })
  await expect(roomDialog).toBeVisible()
  const roomCancel = roomDialog.getByRole("button", { name: "Hủy" })
  const roomSubmit = roomDialog.getByRole("button", { name: "Thêm phòng" })
  await expect(roomCancel).toBeInViewport()
  await expect(roomSubmit).toBeInViewport()
  await expect
    .poll(async () => {
      const box = await roomCancel.boundingBox()
      return box ? box.y + box.height : 999
    })
    .toBeLessThanOrEqual(844)
  await expect
    .poll(async () => {
      const box = await roomSubmit.boundingBox()
      return box ? box.y + box.height : 999
    })
    .toBeLessThanOrEqual(844)
})
