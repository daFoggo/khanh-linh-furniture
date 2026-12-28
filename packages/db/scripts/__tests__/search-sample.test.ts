import { beforeAll, expect, test } from "vite-plus/test"

import { prepareSample, sampleProduct } from "../../src/__tests__/sample.ts"
import { createTestDb } from "../../src/__tests__/test-db.ts"
import type { Db } from "../../src/client.server.ts"
import { productCode } from "../../src/product.ts"
import { createProduct } from "../../src/products.server.ts"
import {
  category,
  promotion,
  promotionProduct,
} from "../../src/schema.server.ts"
import { listProducts } from "../../src/shop.server.ts"
import type { ShopFilter } from "../../src/shop.ts"
import { readPrototype } from "../prototype.ts"

let db: Db
let prototype: Awaited<ReturnType<typeof readPrototype>>
const ids = new Map<string, number>()
const now = new Date("2027-01-11T12:00:00+07:00")

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.db
  const sample = sampleProduct(await prepareSample(databases.admin))
  const photos = sample.photos
    .filter(({ colour }) => colour === null)
    .map((photo) => Object.assign(photo, { role: "main" as const }))
  prototype = await readPrototype()
  const categories = new Map(
    (await db.select().from(category)).map(({ slug, id }) => [slug, id])
  )
  const [onSale] = await db
    .insert(promotion)
    .values({
      name: "Giảm",
      percent: 20,
      startsOn: "2027-01-01",
      endsOn: "2027-01-31",
    })
    .returning({ id: promotion.id })
  await Array.fromAsync(prototype.P.entries(), async ([index, item]) => {
    const colours = [
      { name: item.t ?? prototype.HUE[item.h][1], hex: item.d, hue: item.h },
      ...(prototype.ANH[item.k]?.mau ?? []).map(({ n, d, g }) => ({
        name: n,
        hex: d,
        hue: g || null,
      })),
    ]
    const id = await createProduct(
      db,
      {
        ...sample,
        slug: `mon-${index}`,
        name: item.n,
        material: item.m,
        categoryId: categories.get(item.c) ?? sample.categoryId,
        colours,
        sizes: sample.sizes.slice(0, 1),
        variants: colours.map(({ name }) => ({
          colour: name,
          size: "1m6",
          price: item.o ?? item.p,
          stock: { state: "in-stock" },
        })),
        photos: photos,
      },
      { userId: null, publish: true }
    )
    if (typeof id === "string" || !onSale) throw new Error(item.k)
    ids.set(item.n, id)
    if (item.o !== undefined)
      await db
        .insert(promotionProduct)
        .values({ promotionId: onSale.id, productId: id })
  })
}, 120_000)

async function find(q: string, filter: Partial<ShopFilter> = {}) {
  const page = (number: number) =>
    listProducts(db, { q, ...filter, page: number }, now)
  const [first, second] = await Promise.all([page(1), page(2)])
  const items = [...first.items, ...second.items]
  expect(first.total).toBe(items.length)
  return items
}
const namesOf = async (q: string) => (await find(q)).map(({ name }) => name)
const kindsOf = async (q: string) => [
  ...new Set((await find(q)).map((item) => item.category.slug)),
]
const inCategory = (slug: string) =>
  prototype.P.filter(({ c }) => c === slug).map(({ n }) => n)

test("without accents the lamps come first, then what is black", async () => {
  const names = await namesOf("den")
  const lamps = inCategory("den")
  expect(new Set(names.slice(0, lamps.length))).toEqual(new Set(lamps))
  expect(names).toContain("Ghế ăn Càng Cua")
})

test.each(["đèn", "ĐÈN", "Đèn!", "đèn".normalize("NFD")])(
  "with its accent %s finds lamps only",
  async (q) => {
    expect(new Set(await namesOf(q))).toEqual(new Set(inCategory("den")))
  }
)

test("đen finds what is black, and a lamp only when it is black", async () => {
  const names = await namesOf("đen")
  expect(names).toContain("Ghế ăn Càng Cua")
  expect(names).toContain("Đèn thả Phễu")
  expect(names).not.toContain("Đèn bàn Nấm")
})

test("an accent that fits nothing is let go", async () => {
  expect(await namesOf("ghê")).toEqual(await namesOf("ghe"))
})

test("a whole word goes before the start of another", async () => {
  expect(await kindsOf("ghe")).toEqual(["ghe"])
  expect(new Set(await namesOf("ghế da"))).toEqual(
    new Set(["Ghế xoay Hạt Dẻ", "Ghế bành Thu"])
  )
  expect(new Set(await namesOf("ghe da"))).toEqual(
    new Set(["Ghế xoay Hạt Dẻ", "Ghế bành Thu"])
  )
})

test.each([
  ["so", "sofa"],
  ["giuo", "giuong"],
  ["đè", "den"],
  ["sa lông", "sofa"],
  ["sô pha", "sofa"],
  ["tủ quần áo", "tu"],
  ["giường ngủ", "giuong"],
])("%s finds every product of %s", async (q, slug) => {
  expect(await namesOf(q)).toEqual(expect.arrayContaining(inCategory(slug)))
})

test.each([
  ["bàn tr", "Bàn trà Đĩa"],
  ["giường ngủ", "Giường Mộc"],
  ["kệ ti vi gỗ sáng", "Tủ thấp Sảnh"],
  ["so", "Ghế ăn Sò"],
])("%s has %s in front", async (q, name) => {
  expect((await namesOf(q))[0]).toBe(name)
})

test("a lamp for the bed is a table lamp", async () => {
  const names = await namesOf("đèn ngủ")
  expect(names).toContain("Đèn bàn Nấm")
  expect(names).not.toContain("Đèn thả Phễu")
})

test("the last word may be half typed, an earlier one may not", async () => {
  expect(await namesOf("sofa nhxx")).toEqual([])
  expect(await namesOf("so nắng")).toEqual([])
  expect(await namesOf("sofa nắ")).toEqual(["Sofa Nắng 3 chỗ"])
})

test("the name counts more than the material", async () => {
  const names = await namesOf("hạt dẻ")
  expect(names[0]).toBe("Ghế xoay Hạt Dẻ")
  expect(names).toContain("Bàn ăn Vành 4 người")
})

test("colours are found, also with the word for colour", async () => {
  expect(await namesOf("sofa cổ vịt")).toEqual(["Sofa Mây 3 chỗ"])
  expect(await namesOf("sofa màu cổ vịt")).toEqual(["Sofa Mây 3 chỗ"])
})

test("a product is found by its code, and by no part of it", async () => {
  const id = ids.get("Gương Sỏi") ?? 0
  const code = productCode(id)
  expect(await namesOf(code)).toEqual(["Gương Sỏi"])
  expect(await namesOf(code.toLowerCase().replace("-", " "))).toEqual([
    "Gương Sỏi",
  ])
  expect(await namesOf(code.replace("-", ""))).toEqual(["Gương Sỏi"])
  expect(await namesOf("kl")).toEqual([])
})

test("a price in the text has both its ends, cheapest first", async () => {
  expect(await namesOf("bàn trà dưới 4,9 triệu")).toEqual(["Bàn trà Đĩa"])
  expect(await namesOf("bàn trà dưới 4,8 triệu")).toEqual([])
  const all = await find("từ 5 đến 10tr")
  const prices = all.map(({ price }) => price)
  expect(prices).toEqual(prices.toSorted((a, b) => a - b))
  expect(Math.min(...prices)).toBeGreaterThanOrEqual(5_000_000)
  expect(Math.max(...prices)).toBeLessThanOrEqual(10_000_000)
  const dearest = await find("từ 5 đến 10tr", { sort: "gia-giam" })
  expect(dearest[0]?.price).toBe(prices.at(-1))
})

test.each([
  ["ghế giá dưới 5 triệu", "ghe", 0, 5e6],
  ["sofa giá từ 5 đến 20 triệu", "sofa", 5e6, 20e6],
  ["sofa giá 10 - 20 triệu", "sofa", 10e6, 20e6],
  ["sofa tầm giá 10 - 20 triệu", "sofa", 10e6, 20e6],
  ["đèn từ 500 đến 2 triệu", "den", 5e5, 2e6],
  ["đèn dưới 2tr5", "den", 0, 25e5],
  ["đèn dưới 1.500k", "den", 0, 15e5],
  ["ghế dưới 5.000.000", "ghe", 0, 5e6],
  ["ghế dưới 5000000đ", "ghe", 0, 5e6],
  ["sofa 20 triệu trở lên", "sofa", 20e6, Infinity],
  ["ghế 5 triệu trở xuống", "ghe", 0, 5e6],
])("%s finds every %s from %i to %i", async (q, slug, from, to) => {
  const own = await listProducts(db, { category: slug, page: 1 }, now)
  const expected = own.items.filter(({ price }) => price >= from && price <= to)
  expect(expected.length).toBeGreaterThan(0)
  expect((await find(q)).map(({ id }) => id)).toEqual(
    expect.arrayContaining(expected.map(({ id }) => id))
  )
  expect(
    (await find(q)).filter(({ price }) => price < from || price > to)
  ).toEqual([])
})

test("a sale is found by what it is called", async () => {
  const names = await namesOf("sofa khuyến mãi")
  expect(new Set(names)).toEqual(
    new Set(
      prototype.P.filter(({ c, o }) => c === "sofa" && o).map(({ n }) => n)
    )
  )
})

test.each([":*", "&", "'", "!|<->()", "\\", "   ", "!!!", "🛋️"])(
  "%s finds nothing and breaks nothing",
  async (q) => {
    expect(await namesOf(q)).toEqual([])
  }
)

test("operators between words are only spaces", async () => {
  expect(await namesOf("đèn:* & !'bàn | ")).toEqual(await namesOf("đèn bàn"))
})
