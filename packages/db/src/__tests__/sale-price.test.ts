import { eq } from "drizzle-orm"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { createProduct } from "../products.server.ts"
import { discounts, salePrice } from "../sale-price.server.ts"
import { promotion, promotionProduct, variant } from "../schema.server.ts"
import { prepareSample, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let categoryId: number
let count = 0

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.db
  categoryId = await prepareSample(databases.admin)
})

async function create(price: number, ...percents: [number, boolean?][]) {
  count += 1
  const productId = await createProduct(
    db,
    {
      ...sampleProduct(categoryId),
      slug: `gia-${count}`,
      variants: [
        { colour: "Nâu", size: "1m6", price, stock: { state: "in-stock" } },
      ],
    },
    { userId: null, publish: true }
  )
  if (typeof productId === "string") throw new Error(productId)
  const rows = await db
    .insert(promotion)
    .values(
      percents.map(([percent, hidden]) => ({
        name: `Giảm ${percent}`,
        percent,
        startsOn: "2027-01-10",
        endsOn: "2027-01-12",
        hiddenAt: hidden ? new Date() : null,
      }))
    )
    .returning()
  await db
    .insert(promotionProduct)
    .values(rows.map(({ id }) => ({ promotionId: id, productId })))
  return productId
}

async function priceAt(id: number, now: string) {
  const discount = discounts(db, new Date(now))
  const [row] = await db
    .select({ price: salePrice(variant.price, discount.percent) })
    .from(variant)
    .leftJoin(discount, eq(discount.productId, variant.productId))
    .where(eq(variant.productId, id))
  return row?.price
}

const during = "2027-01-11T12:00:00+07:00"

test("a promotion runs from the first to the last second in Vietnam", async () => {
  const id = await create(1_000_000, [10])
  expect(await priceAt(id, "2027-01-09T23:59:59+07:00")).toBe(1_000_000)
  expect(await priceAt(id, "2027-01-10T00:00:00+07:00")).toBe(900_000)
  expect(await priceAt(id, "2027-01-12T23:59:59+07:00")).toBe(900_000)
  expect(await priceAt(id, "2027-01-13T00:00:00+07:00")).toBe(1_000_000)
})

test("the highest percent counts, a hidden promotion does not", async () => {
  expect(await priceAt(await create(1_000_000, [10], [25]), during)).toBe(
    750_000
  )
  expect(await priceAt(await create(1_000_000, [10], [50, true]), during)).toBe(
    900_000
  )
})

test("the price is rounded down to a thousand and stays above zero", async () => {
  expect(await priceAt(await create(1_999_000, [15]), during)).toBe(1_699_000)
  expect(await priceAt(await create(2000, [90]), during)).toBe(1000)
  expect(await priceAt(await create(2_000_000_000, [1]), during)).toBe(
    1_980_000_000
  )
})
