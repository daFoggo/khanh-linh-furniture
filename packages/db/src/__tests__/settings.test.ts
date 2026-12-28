import { eq } from "drizzle-orm"
import { expect, test } from "vite-plus/test"

import { setting } from "../schema.server.ts"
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

test("the settings are read whole or not at all", async () => {
  const { db } = await createTestDb()
  expect(await readSettings(db)).toBeUndefined()
  const { legal, ...others } = values
  await db
    .insert(setting)
    .values(Object.entries(others).map(([key, value]) => ({ key, value })))
  expect(await readSettings(db)).toBeUndefined()
  await db.insert(setting).values({ key: "legal", value: legal })
  expect(await readSettings(db)).toEqual(values)

  await db
    .update(setting)
    .set({ value: { privacy: "" } })
    .where(eq(setting.key, "legal"))
  await expect(readSettings(db)).rejects.toThrow("complaints")
})
