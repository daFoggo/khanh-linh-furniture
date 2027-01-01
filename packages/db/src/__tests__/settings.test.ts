import { eq } from "drizzle-orm"
import { expect, test } from "vite-plus/test"

import { createWithHistory } from "../history.server.ts"
import { setting } from "../schema.server.ts"
import { type Settings, settingSchemas, settingsSchema } from "../settings.ts"
import {
  listSettingsAdmin,
  readOldSetting,
  readSettingHistory,
  readSettings,
  restoreSetting,
  saveSetting,
} from "../settings.server.ts"
import { createTestDb } from "./test-db.ts"

const values: Settings = {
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

const refused = (key: "policy" | "seller", changes: Record<string, unknown>) =>
  settingSchemas[key]
    .safeParse({ ...values[key], ...changes })
    .error?.issues.map(({ path }) => path[0])

test.each([
  ["policy", "depositPercent", [0, 100], [-1, 101, 30.5, "30"]],
  ["policy", "freeShippingFrom", [0, 2_000_000_000], [-1, 2_000_000_001, 0.5]],
  ["policy", "shippingFee", [0, 2_000_000_000], [-1, 2_000_000_001, 0.5]],
  [
    "policy",
    "cityDays",
    [
      [0, 0],
      [1, 365],
    ],
    [[3, 2], [-1, 2], [1, 366], [1]],
  ],
  [
    "policy",
    "farDays",
    [
      [0, 0],
      [1, 365],
    ],
    [[3, 2], [-1, 2], [1, 366], [1]],
  ],
  ["policy", "cutoffHour", [0, 23], [-1, 24, 9.5]],
  ["policy", "frameWarrantyMonths", [0, 365], [-1, 366, 1.5]],
  ["policy", "otherWarrantyMonths", [0, 365], [-1, 366, 1.5]],
  ["policy", "returnDays", [0, 365], [-1, 366, 1.5]],
  ["policy", "opensAt", ["0:00", "08:30"], ["24:00", "8:60", "8h30", ""]],
  ["policy", "closesAt", ["23:59", "20:30"], ["24:00", "20:60", "20h", ""]],
  ["seller", "name", ["K"], ["", "  ", "K".repeat(201)]],
  ["seller", "address", ["", "1 Phố Thử"], ["K".repeat(201)]],
  ["seller", "taxCode", ["", "0101234567"], ["1".repeat(201)]],
  [
    "seller",
    "zalo",
    ["090000000", "0".repeat(15)],
    ["", "0900", "0".repeat(16), "0900 000 000", "zalo.me/0900000000"],
  ],
  ["seller", "email", ["a@b.vn"], ["", "chao", "chao@", "chao @b.vn"]],
] as const)("%s refuses a wrong %s", (key, field, right, wrong) => {
  const answers = (list: readonly unknown[]) =>
    list.map((value) => refused(key, { [field]: value })?.[0])
  expect(answers(right)).toEqual(right.map(() => undefined))
  expect(answers(wrong)).toEqual(wrong.map(() => field))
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

test("policy validates real holiday dates and opensAt before closesAt", () => {
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      holidays: ["1/1", "30/4", "29/2/2028"],
    }).success
  ).toBe(true)
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      holidays: ["32/13"],
    }).success
  ).toBe(false)
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      holidays: ["31/4"],
    }).success
  ).toBe(false)
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      holidays: ["29/2/2027"],
    }).success
  ).toBe(false)
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      opensAt: "8:30",
      closesAt: "20:00",
    }).success
  ).toBe(true)
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      opensAt: "20:00",
      closesAt: "8:30",
    }).success
  ).toBe(false)
  expect(
    settingSchemas.policy.safeParse({
      ...values.policy,
      opensAt: "09:00",
      closesAt: "09:00",
    }).success
  ).toBe(false)
})

test("admin settings save, detect stale versions, keep history per key, and restore cleanly", async () => {
  const { db, admin } = await createTestDb()
  expect(await listSettingsAdmin(db)).toEqual({
    unusable: ["policy", "seller", "legal"],
  })
  await Promise.all(
    Object.entries(values).map(([key, value]) =>
      createWithHistory(db, "setting", null, async (tx) => {
        const [row] = await tx
          .insert(setting)
          .values({ key, value })
          .returning({ id: setting.id })
        if (!row) throw new Error("setting not inserted")
        return { id: row.id, data: value }
      })
    )
  )

  const initial = await listSettingsAdmin(db)
  expect(initial.settings).toBeDefined()
  if (!initial.settings) return
  expect(initial.settings.policy.version).toBe(1)

  const updatedPolicy = { ...values.policy, returnDays: 19 }
  expect(
    await saveSetting(db, { key: "policy", version: 1 }, updatedPolicy, null)
  ).toBe(2)
  expect(
    await saveSetting(
      db,
      { key: "policy", version: 1 },
      { ...values.policy, returnDays: 30 },
      null
    )
  ).toBe("stale")
  expect(await readSettings(db)).toEqual({
    settings: { ...values, policy: updatedPolicy },
  })

  const updatedSeller = { ...values.seller, name: "Khánh Linh Mới" }
  expect(
    await saveSetting(db, { key: "seller", version: 1 }, updatedSeller, null)
  ).toBe(2)
  const updatedLegal = { ...values.legal, privacy: "Riêng tư mới." }
  expect(
    await saveSetting(db, { key: "legal", version: 1 }, updatedLegal, null)
  ).toBe(2)

  expect(await readOldSetting(db, "policy", 1)).toEqual(values.policy)
  expect(await readOldSetting(db, "policy", 99)).toBeUndefined()
  expect(
    await restoreSetting(db, { key: "policy", version: 1, from: 1 }, null)
  ).toBe("stale")
  expect(
    await restoreSetting(db, { key: "policy", version: 2, from: 1 }, null)
  ).toBe(3)
  expect(await readSettings(db)).toEqual({
    settings: {
      policy: values.policy,
      seller: updatedSeller,
      legal: updatedLegal,
    },
  })
  expect(
    await restoreSetting(db, { key: "policy", version: 3, from: 2 }, null)
  ).toBe(4)
  expect(
    (await readSettingHistory(db, "policy"))?.map((r) => r.action)
  ).toEqual(["restored", "restored", "saved", "created"])
  expect(
    (await readSettingHistory(db, "seller"))?.map((r) => r.action)
  ).toEqual(["saved", "created"])

  const { db: emptyDb } = await createTestDb()
  expect(await readSettingHistory(emptyDb, "policy")).toBeUndefined()
  expect(
    await saveSetting(
      emptyDb,
      { key: "policy", version: 1 },
      values.policy,
      null
    )
  ).toBe("unreadable")
  expect(
    await restoreSetting(emptyDb, { key: "policy", version: 1, from: 1 }, null)
  ).toBe("unreadable")

  await admin
    .update(setting)
    .set({ value: { broken: true } })
    .where(eq(setting.key, "legal"))
  expect(await listSettingsAdmin(db)).toEqual({ unusable: ["legal"] })
})
