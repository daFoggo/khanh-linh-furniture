import { mkdtemp, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"

import { count, eq, inArray } from "drizzle-orm"
import { afterAll, beforeAll, expect, test, vi } from "vite-plus/test"

import { createTestDb } from "../../src/__tests__/test-db.ts"
import type { Db } from "../../src/client.server.ts"
import type * as PhotoSizes from "../../src/photo-sizes.ts"
import { photoFile } from "../../src/photo-sizes.ts"
import { readProduct } from "../../src/products.server.ts"
import { discounts, salePrice } from "../../src/sale-price.server.ts"
import * as tables from "../../src/schema.server.ts"
import { readSettings } from "../../src/settings.server.ts"
import { isSampleValue } from "../../src/sample-values.ts"
import { settingSchemas } from "../../src/settings.ts"
import { listProducts, readShopProduct } from "../../src/shop.server.ts"
import { listSitemap } from "../../src/sitemap.server.ts"
import { importSample } from "../import-sample.ts"
import { readPrototype } from "../prototype.ts"

const resized = vi.hoisted<{ width: number; widths: number[] }[]>(() => [])

vi.mock("../../src/photo-sizes.ts", async (importOriginal) => {
  const sizes = await importOriginal<typeof PhotoSizes>()
  return {
    ...sizes,
    photoWidths: (width: number) => {
      if (resized.length > 0) return []
      const widths = sizes.photoWidths(width)
      resized.push({ width, widths })
      return widths
    },
  }
})

let db: Db
let dataDir: string
let prototype: Awaited<ReturnType<typeof readPrototype>>

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.admin
  dataDir = await mkdtemp(join(tmpdir(), "sample-"))
  prototype = await readPrototype()
  await importSample(db, dataDir)
}, 120_000)
afterAll(() => rm(dataDir, { recursive: true }))

async function bySlug(slug: string) {
  const [row] = await db
    .select({ id: tables.product.id })
    .from(tables.product)
    .where(eq(tables.product.slug, slug))
  const found = row && (await readProduct(db, row.id))
  if (!found) throw new Error(`no ${slug}`)
  return { ...found, id: row.id }
}

test("everything in the prototype is there", async () => {
  const colours =
    prototype.P.length +
    Object.values(prototype.ANH).flatMap(({ mau }) => mau).length
  expect(prototype.P.length).toBeGreaterThan(40)
  expect(await db.$count(tables.product)).toBe(prototype.P.length)
  expect(await db.$count(tables.size)).toBe(prototype.P.length)
  expect(await db.$count(tables.colour)).toBe(colours)
  expect(await db.$count(tables.variant)).toBe(colours)
  expect(await db.$count(tables.room)).toBe(4)
  expect(await db.$count(tables.faq)).toBe(7)
  expect(await db.$count(tables.showroom)).toBe(2)
  expect(
    await db.$count(tables.productPhoto, eq(tables.productPhoto.role, "main"))
  ).toBe(colours)
})

test("everything that can be edited has its first revision", async () => {
  const rows = await db
    .select({ entity: tables.revision.entity, count: count() })
    .from(tables.revision)
    .where(eq(tables.revision.action, "created"))
    .groupBy(tables.revision.entity)
  expect(
    Object.fromEntries(rows.map((row) => [row.entity, row.count]))
  ).toEqual({
    product: prototype.P.length,
    room: 4,
    promotion: await db.$count(tables.promotion),
    faq: 7,
    showroom: 2,
    setting: 3,
  })
  expect(await readSettings(db)).toHaveProperty("settings")
})

test("the categories that every database starts with are those of the prototype", async () => {
  const rows = await db
    .select()
    .from(tables.category)
    .orderBy(tables.category.position)
  expect(
    rows.map(({ slug, name, tint, shape, shapeActive }) => [
      slug,
      name,
      tint,
      shape,
      shapeActive,
    ])
  ).toEqual([
    ...prototype.CATS.filter(([key]) => key !== "best" && key !== "sale").map(
      ([slug, name, , , , tint, shape, active]) => [
        slug,
        name,
        tint,
        shape,
        active,
      ]
    ),
    ["khac", "Khác", null, null, null],
  ])
})

test("a product has its colours, photos and first price", async () => {
  const { id, product, publishedAt } = await bySlug("sofa-dong-3-cho")
  expect(publishedAt).not.toBeNull()
  expect(product).toMatchObject({
    name: "Sofa Đồng 3 chỗ",
    material: "Bọc da",
    wide: true,
    tileScale: 86,
    sizes: [{ width: 226, depth: 92, height: 78 }],
    colours: [
      { name: "Caramel", hex: "#a9692c", hue: "nau" },
      { name: "Nâu hạt dẻ", hue: "nau" },
      { name: "Xám", hue: "xam" },
    ],
  })
  expect(product.variants.map(({ price }) => price)).toEqual([
    38_900_000, 38_900_000, 38_900_000,
  ])
  expect(product.photos[0]).toMatchObject({
    role: "main",
    colour: "Caramel",
    box: { x: 60, y: 420, width: 880, height: 339 },
  })

  const discount = discounts(db, new Date())
  const rows = await db
    .select({ price: salePrice(tables.variant.price, discount.percent) })
    .from(tables.variant)
    .leftJoin(discount, eq(discount.productId, tables.variant.productId))
    .where(eq(tables.variant.productId, id))
  expect(rows[0]?.price).toBe(31_120_000)
})

test("everything that is imported is in stock", async () => {
  const rows = await db
    .selectDistinct({ stock: tables.variant.stock })
    .from(tables.variant)
  expect(rows).toEqual([{ stock: "in-stock" }])
})

test("goods seen only in a room photo are shown to visitors", async () => {
  const inRooms = prototype.P.filter(({ scene }) => scene).map(({ n }) => n)
  expect(inRooms.length).toBeGreaterThan(0)
  const rows = await db
    .select({ slug: tables.product.slug, kind: tables.category.slug })
    .from(tables.product)
    .innerJoin(
      tables.category,
      eq(tables.category.id, tables.product.categoryId)
    )
    .where(inArray(tables.product.name, inRooms))
  expect(rows).toHaveLength(inRooms.length)
  const now = new Date()
  const { products } = await listSitemap(db)
  await Promise.all(
    rows.map(async ({ slug, kind }) => {
      expect(products.map((item) => item.slug)).toContain(slug)
      expect(await readShopProduct(db, slug, now)).toMatchObject({
        photo: { transparent: false, box: null },
        isSoldOut: false,
      })
      const { items } = await listProducts(db, { category: kind, page: 1 }, now)
      expect(items.map((item) => item.slug)).toContain(slug)
    })
  )
})

test("a product seen only in a room has a main photo without a box", async () => {
  const { product } = await bySlug("guong-soi")
  expect(product.photos).toMatchObject([
    { role: "main", box: null },
    { role: "extra", focusX: 20, focusY: 10 },
  ])
})

test("an extra photo on a clear ground is drawn as a cut-out, whole", async () => {
  const extras = await db
    .select({
      transparent: tables.photo.transparent,
      box: tables.productPhoto.box,
    })
    .from(tables.productPhoto)
    .innerJoin(tables.photo, eq(tables.photo.id, tables.productPhoto.photoId))
    .where(eq(tables.productPhoto.role, "extra"))
  const cutOuts = extras.filter(({ transparent }) => transparent)
  expect(cutOuts).toHaveLength(46)
  expect(cutOuts.map(({ box }) => box)).toEqual(
    cutOuts.map(() => ({ x: 0, y: 0, width: 1000, height: 1000 }))
  )
  expect(
    extras.filter(({ transparent, box }) => !transparent && box !== null)
  ).toEqual([])
})

test("every photo keeps its original, and is served in the sizes it was given", async () => {
  const photos = await db.select().from(tables.photo)
  const originals = await readdir(join(dataDir, "originals"))
  expect(photos.length).toBeGreaterThan(190)
  expect(originals.toSorted()).toEqual(photos.map(({ id }) => id).toSorted())

  const served = await readdir(join(dataDir, "photos"))
  const id = served[0]?.split("-")[0] ?? ""
  const [first] = resized
  expect(first?.widths.length).toBeGreaterThan(0)
  expect(photos.find((photo) => photo.id === id)?.width).toBe(first?.width)
  expect(served.toSorted()).toEqual(
    first?.widths.map((width) => photoFile(id, width)).toSorted()
  )
})

test("a room lists what is in its photo first", async () => {
  const rows = await db
    .select({ inPhoto: tables.roomProduct.inPhoto })
    .from(tables.roomProduct)
    .innerJoin(tables.room, eq(tables.room.id, tables.roomProduct.roomId))
    .where(eq(tables.room.slug, "phong-khach"))
    .orderBy(tables.roomProduct.position)
  expect(rows.map(({ inPhoto }) => inPhoto)).toEqual([
    ...Array.from({ length: 3 }, () => true),
    ...Array.from({ length: 8 }, () => false),
  ])
})

test("answers take their numbers from the settings", async () => {
  const faqs = await db.select().from(tables.faq)
  const answers = faqs.map(({ answer }) => answer).join("\n")
  expect(answers).toContain("Cọc {coc} tiền hàng")
  expect(answers).not.toMatch(/[<&]/)
  expect(answers).toContain("gửi ảnh cầu thang")
  expect(answers).not.toContain("đội giao")
  const settings = await db.select().from(tables.setting)
  const values = Object.fromEntries(
    settings.map(({ key, value }) => [key, value])
  )
  expect(settingSchemas.policy.parse(values["policy"])).toMatchObject({
    depositPercent: 30,
    returnDays: 7,
  })
  expect(settingSchemas.seller.parse(values["seller"]).zalo).toBe("0900000000")
})

test("what the import makes up for the shop is known as a sample", async () => {
  const { settings } = await readSettings(db)
  if (!settings) throw new Error("no settings")
  const { seller, legal } = settings
  const showrooms = await db.select().from(tables.showroom)
  const values = [
    seller.phone,
    seller.zalo,
    seller.email,
    legal.privacy,
    legal.complaints,
    ...showrooms.map(({ address }) => address),
  ]
  expect(values.filter((value) => !isSampleValue(value))).toEqual([])
})

test("no text of the sample speaks of an order on the site", async () => {
  const rows = await Promise.all(
    Object.values(tables).map((table) => db.select().from(table))
  )
  const lines = JSON.stringify(rows).normalize("NFC").split('","')
  expect(lines.length).toBeGreaterThan(1000)
  expect(
    lines.filter((line) =>
      /đặt hàng|giỏ hàng|đơn của bạn|thanh toán/i.test(line)
    )
  ).toEqual([])
})

test("a second run is refused and changes nothing", async () => {
  const files = await readdir(dataDir, { recursive: true })
  const rows = await db.select().from(tables.product)
  await expect(importSample(db, dataDir)).rejects.toThrow(
    "already has products"
  )
  expect(await db.select().from(tables.product)).toEqual(rows)
  expect(await readdir(dataDir, { recursive: true })).toEqual(files)
})
