import { randomUUID } from "node:crypto"

import { expect, test } from "@playwright/test"
import type { Locator, Page } from "@playwright/test"
import { createDb } from "@workspace/db/client"
import {
  promotionSchema,
  roomSchema,
  showroomSchema,
} from "@workspace/db/content"
import {
  createPromotion,
  listPromotions,
  savePromotion,
} from "@workspace/db/promotions"
import {
  createRoom,
  listRoomsAdmin,
  saveRoom,
  setRoomHidden,
} from "@workspace/db/rooms"
import {
  createShowroom,
  listShowrooms,
  saveShowroom,
  setShowroomHidden,
} from "@workspace/db/showrooms"

import { adminUrl, appUrl } from "./helpers/database"
import { seller, settings } from "./helpers/shop"
import { openAs } from "./helpers/sign-in"

const db = createDb(appUrl)
const admin = createDb(adminUrl)

async function one<T extends { name: string }>(
  rows: Promise<T[]>,
  name: string
) {
  const found = (await rows).find((row) => row.name === name)
  if (!found) throw new Error(`no ${name}`)
  return found
}

async function openRow(page: Page, name: string, title: string) {
  await page.getByRole("button", { name: `Việc với “${name}”` }).click()
  await page.getByRole("menuitem", { name: "Sửa", exact: true }).click()
  return page.getByRole("dialog", { name: title, exact: true })
}

const otherText = "Chữ của người khác"

const kinds = [
  {
    kind: "a promotion",
    path: "/dashboard/promotions",
    title: "Sửa đợt giảm giá",
    field: "Tên đợt",
    add: (name: string) =>
      createPromotion(
        db,
        {
          name,
          percent: 10,
          startsOn: "2098-01-01",
          endsOn: "2098-01-02",
          productIds: [],
        },
        null
      ),
    change: async (name: string) => {
      const row = await one(listPromotions(db), name)
      const values = { ...promotionSchema.parse(row), name: otherText }
      await savePromotion(db, row, values, null)
    },
  },
  {
    kind: "a room",
    path: "/dashboard/rooms",
    title: "Sửa phòng",
    field: "Chữ thay ảnh",
    add: async (name: string) => {
      const [any] = await listRoomsAdmin(db)
      if (!any) throw new Error("no room with a photo")
      const values = {
        ...roomSchema.parse(any),
        name,
        slug: name.toLowerCase(),
      }
      await createRoom(db, values, null)
      const row = await one(listRoomsAdmin(db), name)
      await setRoomHidden(db, { ...row, isHidden: true }, null)
    },
    change: async (name: string) => {
      const row = await one(listRoomsAdmin(db), name)
      const values = { ...roomSchema.parse(row), alt: otherText }
      await saveRoom(db, row, values, null)
    },
  },
  {
    kind: "a showroom",
    path: "/dashboard/showrooms",
    title: "Sửa showroom",
    field: "Địa chỉ",
    add: async (name: string) => {
      await createShowroom(db, { name, address: "1 Phố Thử" }, null)
      const row = await one(listShowrooms(db), name)
      await setShowroomHidden(db, { ...row, isHidden: true }, null)
    },
    change: async (name: string) => {
      const row = await one(listShowrooms(db), name)
      const values = { ...showroomSchema.parse(row), address: otherText }
      await saveShowroom(db, row, values, null)
    },
  },
]

async function saveOnOldVersion(
  place: Locator,
  save: Locator,
  field: string,
  expected: string,
  change: () => Promise<unknown>
) {
  const input = place.getByLabel(field, { exact: true })
  await input.fill("Chữ đang gõ")
  await change()
  await save.click()
  const notice = place.getByRole("alert")
  await expect(notice).toContainText("Người khác vừa sửa mục này.")
  await expect(input).toHaveValue("Chữ đang gõ")
  await notice.getByRole("button", { name: "Xem bản mới" }).click()
  await expect(place.getByRole("region", { name: "Bản mới" })).toContainText(
    expected
  )
  await expect(notice).toBeHidden()
  await expect(input).toHaveValue("Chữ đang gõ")
}

for (const { kind, path, title, field, add, change } of kinds) {
  test(`a save of ${kind} on an old version keeps the text and offers the new one`, async ({
    page,
  }) => {
    const name = `Thu-${randomUUID().slice(0, 8)}`
    await add(name)
    await openAs(page, "lan", path)
    const dialog = await openRow(page, name, title)
    const save = dialog.getByRole("button", { name: "Lưu", exact: true })
    await saveOnOldVersion(dialog, save, field, otherText, () => change(name))
    await expect(
      dialog.getByRole("region", { name: "Bản mới" }).locator("img")
    ).toHaveCount(path.endsWith("/rooms") ? 1 : 0)
    await save.click()
    await expect(dialog).toBeHidden()
  })
}

for (const { key, button, field, expected } of [
  {
    key: "seller",
    button: "Lưu thông tin",
    field: "Tên người bán / cửa hàng",
    expected: seller.name,
  },
  {
    key: "legal",
    button: "Lưu pháp lý",
    field: "Chính sách bảo mật",
    expected: settings.legal.privacy,
  },
]) {
  test(`a save of the ${key} settings on an old version keeps the text and offers the new one`, async ({
    page,
  }) => {
    await openAs(page, "chu", "/dashboard/settings")
    const save = page.getByRole("button", { name: button })
    const card = page.locator("[data-slot=card]").filter({ has: save })
    await saveOnOldVersion(card, save, field, expected, () =>
      admin.$client.query(
        "update setting set version = version + 1 where key = $1",
        [key]
      )
    )
  })
}
