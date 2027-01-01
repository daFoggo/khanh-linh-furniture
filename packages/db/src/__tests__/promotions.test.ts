import { eq } from "drizzle-orm"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { promotionSchema } from "../content.ts"
import { listRevisions, readRevision } from "../history.server.ts"
import { createProduct } from "../products.server.ts"
import {
  createPromotion,
  listPromotionProducts,
  listPromotions,
  promotionStatus,
  restorePromotion,
  savePromotion,
  setPromotionHidden,
  vietnamToday,
} from "../promotions.server.ts"
import { discounts, salePrice } from "../sale-price.server.ts"
import { revision, variant } from "../schema.server.ts"
import { prepareSample, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let admin: Db
let categoryId: number
const productIds: number[] = []

beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
  categoryId = await prepareSample(admin)
  for (let i = 1; i <= 13; i += 1) {
    // oxlint-disable-next-line no-await-in-loop -- deterministic product ID order
    const id = await createProduct(
      db,
      {
        ...sampleProduct(categoryId),
        slug: `promo-item-${i}`,
        name: `Món KM ${i}`,
        variants: [
          {
            colour: "Nâu",
            size: "1m6",
            price: 1_000_000,
            stock: { state: "in-stock" },
          },
        ],
      },
      { userId: null, publish: i <= 12 }
    )
    if (typeof id === "string") throw new Error(id)
    productIds.push(id)
  }
})

const read = async (id: number, now?: Date) =>
  (await listPromotions(db, now)).find((row) => row.id === id)

const priceAt = async (productId: number, now: Date) => {
  const discount = discounts(db, now)
  const [row] = await db
    .select({ price: salePrice(variant.price, discount.percent) })
    .from(variant)
    .leftJoin(discount, eq(discount.productId, variant.productId))
    .where(eq(variant.productId, productId))
  return row?.price
}

test("vietnamToday and promotionStatus obey Asia/Ho_Chi_Minh precedence", () => {
  expect(vietnamToday(new Date("2027-01-09T17:00:00Z"))).toBe("2027-01-10")
  expect(vietnamToday(new Date("2027-01-09T16:59:59Z"))).toBe("2027-01-09")
  const base = { startsOn: "2027-01-10", endsOn: "2027-01-12" }
  expect(promotionStatus({ ...base, isHidden: true }, "2027-01-01")).toBe(
    "hidden"
  )
  expect(promotionStatus({ ...base, isHidden: true }, "2027-01-11")).toBe(
    "hidden"
  )
  expect(promotionStatus({ ...base, isHidden: true }, "2027-01-20")).toBe(
    "hidden"
  )
  expect(promotionStatus({ ...base, isHidden: false }, "2027-01-09")).toBe(
    "upcoming"
  )
  expect(promotionStatus({ ...base, isHidden: false }, "2027-01-10")).toBe(
    "active"
  )
  expect(promotionStatus({ ...base, isHidden: false }, "2027-01-12")).toBe(
    "active"
  )
  expect(promotionStatus({ ...base, isHidden: false }, "2027-01-13")).toBe(
    "ended"
  )
})

test("a promotion discounts 12 products, dedups IDs, stops immediately when hidden, and restores cleanly", async () => {
  const twelve = productIds.slice(0, 12)
  const id = await createPromotion(
    db,
    {
      name: "Đợt 12 món",
      percent: 20,
      startsOn: "2027-06-01",
      endsOn: "2027-06-10",
      productIds: [...twelve, twelve[0] ?? 1],
    },
    null
  )
  expect(typeof id).toBe("number")
  if (typeof id !== "number") return

  const during = new Date("2027-06-05T12:00:00+07:00")
  const created = await read(id, during)
  expect(created).toMatchObject({
    name: "Đợt 12 món",
    percent: 20,
    status: "active",
    version: 1,
    isHidden: false,
  })
  expect(created?.productIds).toHaveLength(12)
  expect(await readRevision(db, "promotion", id, 1)).toMatchObject({
    productIds: twelve,
  })
  expect(await priceAt(twelve[0] ?? 0, during)).toBe(800_000)
  expect(await priceAt(twelve[11] ?? 0, during)).toBe(800_000)

  const edited = await savePromotion(
    db,
    { id, version: 1 },
    {
      name: "Đợt thu gọn",
      percent: 30,
      startsOn: "2027-06-01",
      endsOn: "2027-06-10",
      productIds: twelve.slice(0, 2),
    },
    null
  )
  expect(edited).toBe(2)
  expect(await priceAt(twelve[0] ?? 0, during)).toBe(700_000)
  expect(await priceAt(twelve[11] ?? 0, during)).toBe(1_000_000)

  expect(
    await setPromotionHidden(db, { id, version: 2, isHidden: true }, null)
  ).toBe(3)
  expect(await priceAt(twelve[0] ?? 0, during)).toBe(1_000_000)
  expect(await read(id, during)).toMatchObject({
    status: "hidden",
    isHidden: true,
  })

  expect(
    await setPromotionHidden(db, { id, version: 3, isHidden: true }, null)
  ).toBe("unchanged")

  expect(await restorePromotion(db, { id, version: 3, from: 1 }, null)).toBe(4)
  expect(await read(id, during)).toMatchObject({
    name: "Đợt 12 món",
    percent: 20,
    isHidden: true,
    version: 4,
  })
  expect((await read(id, during))?.productIds).toHaveLength(12)

  expect(await restorePromotion(db, { id, version: 4, from: 2 }, null)).toBe(5)
  expect(
    await setPromotionHidden(db, { id, version: 5, isHidden: false }, null)
  ).toBe(6)
  expect(await priceAt(twelve[0] ?? 0, during)).toBe(700_000)
  expect(
    (await listRevisions(db, "promotion", id)).map((r) => r.action)
  ).toEqual(["shown", "restored", "restored", "hidden", "saved", "created"])
})

test("missing product IDs and unreadable revisions are refused cleanly", async () => {
  expect(
    await createPromotion(
      db,
      {
        name: "Lỗi FK",
        percent: 10,
        startsOn: "2027-07-01",
        endsOn: "2027-07-02",
        productIds: [999_999],
      },
      null
    )
  ).toBe("missing-product")

  const id = await createPromotion(
    db,
    {
      name: "Đợt rỗng",
      percent: 10,
      startsOn: "2027-07-01",
      endsOn: "2027-07-02",
      productIds: [],
    },
    null
  )
  if (typeof id !== "number") throw new Error(id)

  expect(
    await savePromotion(
      db,
      { id, version: 1 },
      {
        name: "Đợt rỗng",
        percent: 10,
        startsOn: "2027-07-01",
        endsOn: "2027-07-02",
        productIds: [999_999],
      },
      null
    )
  ).toBe("missing-product")
  expect((await read(id))?.version).toBe(1)

  await admin
    .update(revision)
    .set({
      data: {
        name: "Món không tồn tại",
        percent: 10,
        startsOn: "2027-07-01",
        endsOn: "2027-07-02",
        productIds: [999_999],
      },
    })
    .where(eq(revision.entityId, id))
  expect(await restorePromotion(db, { id, version: 1, from: 1 }, null)).toBe(
    "missing-product"
  )

  await admin
    .update(revision)
    .set({ data: { name: "Hỏng" } })
    .where(eq(revision.entityId, id))
  expect(await restorePromotion(db, { id, version: 1, from: 1 }, null)).toBe(
    "unreadable"
  )
})

test("two concurrent saves on the same promotion version let only one win", async () => {
  const id = await createPromotion(
    db,
    {
      name: "Race",
      percent: 10,
      startsOn: "2027-08-01",
      endsOn: "2027-08-05",
      productIds: [productIds[0] ?? 1],
    },
    null
  )
  if (typeof id !== "number") throw new Error(id)

  const results = await Promise.all([
    savePromotion(
      db,
      { id, version: 1 },
      {
        name: "Người A",
        percent: 15,
        startsOn: "2027-08-01",
        endsOn: "2027-08-05",
        productIds: [productIds[0] ?? 1],
      },
      null
    ),
    savePromotion(
      db,
      { id, version: 1 },
      {
        name: "Người B",
        percent: 25,
        startsOn: "2027-08-01",
        endsOn: "2027-08-05",
        productIds: [productIds[1] ?? 1],
      },
      null
    ),
  ])
  expect(results.filter((r) => r === 2)).toHaveLength(1)
  expect(results.filter((r) => r === "stale")).toHaveLength(1)
  expect((await read(id))?.version).toBe(2)
})

test("listPromotionProducts returns published and draft products with codes and categories", async () => {
  const options = await listPromotionProducts(db)
  expect(options).toHaveLength(13)
  expect(options.find((item) => item.id === productIds[0])).toMatchObject({
    name: "Món KM 1",
    isPublished: true,
    isHidden: false,
  })
  expect(options.find((item) => item.id === productIds[12])).toMatchObject({
    name: "Món KM 13",
    isPublished: false,
    isHidden: false,
  })
})

test("a sale holds 5,000 products, and is saved and restored", async () => {
  const many = 5000
  const { rows } = await admin.$client.query<{ id: number }>(
    `insert into product (slug, name, category_id, material, description, tile_scale, position)
     select 'many-' || n, 'Many ' || n, $1, 'Gỗ', '', 90, 1000 + n
     from generate_series(1, $2::int) as n returning id`,
    [categoryId, many]
  )
  const ids = rows.map((row) => row.id)
  const sale = {
    name: "Cả cửa hàng",
    percent: 10,
    startsOn: "2027-03-01",
    endsOn: "2027-03-05",
    productIds: ids,
  }
  expect(promotionSchema.safeParse(sale).success).toBe(true)
  expect(
    promotionSchema.safeParse({ ...sale, productIds: [...ids, 1] }).success
  ).toBe(false)
  const id = await createPromotion(db, sale, null)
  if (typeof id !== "number") throw new Error(id)
  expect(await savePromotion(db, { id, version: 1 }, sale, null)).toBe(2)
  expect(await restorePromotion(db, { id, version: 2, from: 1 }, null)).toBe(3)
  expect((await read(id))?.productIds).toHaveLength(many)
})
