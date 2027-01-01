import { eq } from "drizzle-orm"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { readKindLinks, readProductLinks } from "../links.server.ts"
import type { PostBlock } from "../post.ts"
import { createPost, setPostHidden } from "../posts.server.ts"
import type { Product } from "../product.ts"
import { createProduct } from "../products.server.ts"
import {
  category,
  product,
  promotion,
  promotionProduct,
  room,
  roomProduct,
} from "../schema.server.ts"
import { prepareSample, samplePost, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

const million = 1_000_000
const now = new Date("2027-01-11T12:00:00+07:00")
const live = { userId: null, publish: true }
let db: Db
let admin: Db
let count = 0

beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
  await prepareSample(admin)
})

async function addKind() {
  count += 1
  const slug = `loai-${count}`
  const [row] = await admin
    .insert(category)
    .values({ slug, name: slug, position: 100 + count, tint: "sky" })
    .returning({ id: category.id })
  if (!row) throw new Error("no kind")
  return { id: row.id, slug }
}

async function addProduct(kind: number, values: Partial<Product> = {}) {
  count += 1
  const id = await createProduct(
    db,
    { ...sampleProduct(kind), slug: `mon-${count}`, ...values },
    live
  )
  if (typeof id === "string") throw new Error(id)
  return id
}

const offers = (
  ...prices: [number, "in-stock" | "sold-out"][]
): Partial<Product> => ({
  colours: [],
  photos: [
    {
      photoId: "a".repeat(32),
      colour: null,
      role: "main",
      alt: "Ảnh",
      focusX: 50,
      focusY: 50,
      box: null,
    },
  ],
  sizes: prices.map((_, index) => ({
    name: `Cỡ ${index}`,
    width: 100,
    depth: 100,
    height: 100,
  })),
  variants: prices.map(([price, state], index) => ({
    colour: null,
    size: `Cỡ ${index}`,
    price,
    stock: { state },
  })),
})

async function addPost(products: number[], options = live) {
  count += 1
  const content: PostBlock[] = [
    { type: "heading", attrs: { level: 2 }, content: [] },
    { type: "paragraph", content: [{ type: "text", text: "Chữ" }] },
    ...products.map((productId): PostBlock => ({
      type: "productCard",
      attrs: { productId },
    })),
  ]
  const slug = `bai-${count}`
  const id = await createPost(
    db,
    { ...samplePost, slug, title: slug, content: { type: "doc", content } },
    options
  )
  if (typeof id === "string") throw new Error(id)
  return { id, slug }
}

async function addRoom(
  products: [id: number, inPhoto: boolean][],
  hiddenAt: Date | null = null
) {
  count += 1
  const slug = `phong-${count}`
  const [row] = await db
    .insert(room)
    .values({
      slug,
      name: slug,
      photoId: "a".repeat(32),
      alt: "Phòng",
      position: count,
      hiddenAt,
    })
    .returning({ id: room.id })
  if (!row) throw new Error("no room")
  await db.insert(roomProduct).values(
    products.map(([productId, inPhoto], position) => ({
      roomId: row.id,
      productId,
      inPhoto,
      position,
    }))
  )
  return slug
}

const slugs = (links: { slug: string }[]) => links.map(({ slug }) => slug)

test("a product names the rooms whose photo shows it, and no hidden room", async () => {
  const { id, slug: kindName } = await addKind()
  const sofa = await addProduct(id)
  const lamp = await addProduct(id)
  const first = await addRoom([
    [lamp, false],
    [sofa, true],
  ])
  await addRoom([[sofa, true]], new Date())
  const second = await addRoom([[sofa, true]])
  const { rooms } = await readProductLinks(db, sofa)
  expect(slugs(rooms)).toEqual([first, second])
  expect(rooms[0]).toEqual({
    slug: first,
    name: first,
    photo: {
      id: "a".repeat(32),
      width: 100,
      height: 100,
      alt: "Phòng",
      focusX: 50,
      focusY: 50,
    },
  })
  expect(await readProductLinks(db, lamp)).toEqual({
    kindName,
    rooms: [],
    posts: [],
  })
})

test("a product and its kind name the three newest articles that show it", async () => {
  const kind = await addKind()
  const other = await addKind()
  const sofa = await addProduct(kind.id)
  const chair = await addProduct(kind.id)
  const lamp = await addProduct(other.id)
  const oldest = await addPost([sofa])
  const both = await addPost([lamp, sofa, chair])
  const ofChair = await addPost([chair])
  await addPost([sofa], { ...live, publish: false })
  const hidden = await addPost([sofa, lamp])
  expect(
    await setPostHidden(db, { id: hidden.id, version: 1, isHidden: true }, null)
  ).not.toBeTypeOf("string")

  expect(slugs((await readProductLinks(db, sofa)).posts)).toEqual([
    both.slug,
    oldest.slug,
  ])
  const ofKind = async (slug: string) =>
    slugs((await readKindLinks(db, slug, now)).posts)
  expect(await ofKind(kind.slug)).toEqual([
    ofChair.slug,
    both.slug,
    oldest.slug,
  ])
  expect(await ofKind(other.slug)).toEqual([both.slug])
  const newest = await addPost([sofa])
  expect(await ofKind(kind.slug)).toEqual([
    newest.slug,
    ofChair.slug,
    both.slug,
  ])

  await db
    .update(product)
    .set({ hiddenAt: new Date() })
    .where(eq(product.id, lamp))
  expect(await ofKind(other.slug)).toEqual([])
})

test("a kind has the prices a customer can pay today", async () => {
  const kind = await addKind()
  const pricesOf = async () => (await readKindLinks(db, kind.slug, now)).prices
  expect(await pricesOf()).toBeUndefined()

  await addProduct(
    kind.id,
    offers([2 * million, "sold-out"], [5 * million, "in-stock"])
  )
  expect(await pricesOf()).toEqual({
    lowest: 5 * million,
    highest: 5 * million,
  })

  await addProduct(kind.id, offers([20 * million, "sold-out"]))
  const cheap = await addProduct(kind.id, offers([4 * million, "in-stock"]))
  const [sale] = await db
    .insert(promotion)
    .values({
      name: "Giảm",
      percent: 25,
      startsOn: "2027-01-10",
      endsOn: "2027-01-12",
    })
    .returning({ id: promotion.id })
  if (!sale) throw new Error("no sale")
  await db
    .insert(promotionProduct)
    .values({ promotionId: sale.id, productId: cheap })
  expect(await pricesOf()).toEqual({
    lowest: 3 * million,
    highest: 20 * million,
  })
})
