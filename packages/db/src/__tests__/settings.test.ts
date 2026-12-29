import { eq } from "drizzle-orm"
import { expect, test } from "vite-plus/test"

import { setting } from "../schema.server.ts"
import { settingSchemas, settingsSchema } from "../settings.ts"
import { readSettings } from "../settings.server.ts"
import { createTestDb } from "./test-db.ts"

const values = {
  policy: {
    depositPercent: 30,
    freeShippingFrom: 10_000_000,
    shippingFee: 300_000,
    cityDays: [2, 4],
    farDays: [5, 8],
    cutoffHour: 15,
    holidays: ["1/1"],
    frameWarrantyMonths: 24,
    otherWarrantyMonths: 12,
    returnDays: 7,
    opensAt: "8:30",
    closesAt: "20:00",
  },
  seller: {
    name: "Khánh Linh",
    address: "",
    taxCode: "",
    phone: "0900000000",
    email: "chao@example.test",
    zalo: "0900000000",
  },
  legal: { privacy: "Riêng tư.", complaints: "Khiếu nại." },
}

test("the settings are read whole, or say which ones cannot be used", async () => {
  const { db } = await createTestDb()
  expect(await readSettings(db)).toEqual({
    unusable: ["policy", "seller", "legal"],
  })
  const { legal, ...others } = values
  await db
    .insert(setting)
    .values(Object.entries(others).map(([key, value]) => ({ key, value })))
  expect(await readSettings(db)).toEqual({ unusable: ["legal"] })
  await db.insert(setting).values({ key: "legal", value: legal })
  expect(await readSettings(db)).toEqual({ settings: values })

  await db
    .update(setting)
    .set({ value: { privacy: "" } })
    .where(eq(setting.key, "legal"))
  expect(await readSettings(db)).toEqual({ unusable: ["legal"] })
})

const accepts = (phone: string) =>
  settingSchemas.seller.safeParse({ ...values.seller, phone }).success

test("the phone is one number, with single spaces or dots between its digits", () => {
  const one = ["0900000111", "0900 000 111", "0900.000.111", "1900 1234"]
  expect(one.filter((phone) => !accepts(phone))).toEqual([])
  const others = [
    "0900 000 111 - 0900 000 222",
    "0900 000 111 0900 000 222",
    "0900 000 111 (24/7)",
    "0900  000 111",
    "0900 000 111.",
    "0900",
    "",
  ]
  expect(others.filter(accepts)).toEqual([])
})

test("settings refuse control characters, keeping newlines and tabs in legal texts", async () => {
  expect(
    settingsSchema.safeParse({
      ...values,
      seller: { ...values.seller, name: "Khánh\nLinh" },
    }).success
  ).toBe(false)
  expect(
    settingsSchema.safeParse({
      ...values,
      seller: { ...values.seller, name: "Khánh\tLinh" },
    }).success
  ).toBe(false)
  expect(
    settingsSchema.safeParse({
      ...values,
      seller: { ...values.seller, address: "Số 1\u0001Hà Nội" },
    }).success
  ).toBe(false)
  const legalWithTab = {
    privacy: "Đoạn 1.\tChi tiết\n\nĐoạn 2.",
    complaints: "Bước 1.\tGọi Zalo\r\nBước 2.",
  }
  expect(
    settingsSchema.safeParse({
      ...values,
      legal: legalWithTab,
    }).success
  ).toBe(true)
  const { db } = await createTestDb()
  await db.insert(setting).values(
    Object.entries({ ...values, legal: legalWithTab }).map(([key, value]) => ({
      key,
      value,
    }))
  )
  expect(await readSettings(db)).toEqual({
    settings: { ...values, legal: legalWithTab },
  })
  expect(
    settingsSchema.safeParse({
      ...values,
      legal: { ...values.legal, privacy: "Đoạn\u00011." },
    }).success
  ).toBe(false)
})
