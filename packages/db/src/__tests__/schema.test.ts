import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { createProduct } from "../products.server.ts"
import { prepareSample, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

let db: Db

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.db
  const first = sampleProduct(await prepareSample(databases.admin))
  await createProduct(db, first, { userId: null, publish: true })
  await createProduct(
    db,
    { ...first, slug: "sofa-binh" },
    { userId: null, publish: true }
  )
})

const other = (table: string) =>
  `(select min(id) from ${table} where product_id = 2)`
const variantRow = (columns: string, values: string) =>
  `insert into variant (product_id, size_id, colour_id, ${columns}) values (1, (select max(id) from size where product_id = 1), (select max(id) from colour where product_id = 1), ${values})`
const promotion = (percent: number, from: string, to: string) =>
  `insert into promotion (name, percent, starts_on, ends_on) values ('x', ${percent}, '${from}', '${to}')`

const check = "23514"
const foreignKey = "23503"
const unique = "23505"

test.each([
  [
    foreignKey,
    `update variant set colour_id = ${other("colour")} where id = 1`,
  ],
  [foreignKey, `update variant set size_id = ${other("size")} where id = 1`],
  [
    foreignKey,
    `update product_photo set colour_id = ${other("colour")} where product_id = 1`,
  ],
  [check, variantRow("price, stock", "5000, 'made-to-order'")],
  [
    check,
    variantRow(
      "price, stock, lead_days_min, lead_days_max",
      "5000, 'made-to-order', 9, 3"
    ),
  ],
  [
    check,
    variantRow(
      "price, stock, lead_days_min, lead_days_max",
      "5000, 'in-stock', 3, 9"
    ),
  ],
  [check, variantRow("price, stock", "5000, 'lost'")],
  [check, "update variant set price = 0"],
  [check, "update variant set price = 1500"],
  [
    unique,
    "update variant set size_id = (select min(id) from size where product_id = 1), colour_id = null where product_id = 1",
  ],
  [unique, "update product set slug = 'sofa-an'"],
  [unique, "update colour set name = 'Nâu' where product_id = 1"],
  [unique, "update size set name = '1m6' where product_id = 1"],
  [check, promotion(0, "2027-01-01", "2027-01-02")],
  [check, promotion(91, "2027-01-01", "2027-01-02")],
  [check, promotion(10, "2027-01-02", "2027-01-01")],
])("Postgres answers %s to %s", async (code, statement) => {
  await expect(db.$client.query(statement)).rejects.toMatchObject({ code })
})

test("a promotion may last one day", async () => {
  const { rowCount } = await db.$client.query(
    promotion(10, "2027-01-01", "2027-01-01")
  )
  expect(rowCount).toBe(1)
})
