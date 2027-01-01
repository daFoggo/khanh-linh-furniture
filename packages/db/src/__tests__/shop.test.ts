import { eq } from "drizzle-orm"
import { beforeAll, expect, test } from "vite-plus/test"

import type { Db } from "../client.server.ts"
import { createPost, setPostHidden } from "../posts.server.ts"
import type { Product } from "../product.ts"
import { createProduct, updateProductPrices } from "../products.server.ts"
import {
  category,
  faq,
  photo,
  product,
  productPhoto,
  promotion,
  promotionProduct,
  room,
  roomProduct,
  showroom,
  variant,
} from "../schema.server.ts"
import {
  findProductId,
  listCartProducts,
  listCategories,
  listHomeCandidates,
  listPosts,
  listProductIdsInRooms,
  listProducts,
  listProductsById,
  listRooms,
  listShopFaqs,
  listSizes,
  listShowrooms,
  readPost,
  readRoom,
  readShopProduct,
} from "../shop.server.ts"
import { pickVariant, productCode, type ShopFilter } from "../shop.ts"
import { type ShareKind, shareKinds } from "../share-image.server.ts"
import { readShareSource } from "../share-source.server.ts"
import { listSitemap } from "../sitemap.server.ts"
import { samplePost, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

const million = 1_000_000
const now = new Date("2027-01-11T12:00:00+07:00")
const inStock = { state: "in-stock" } as const
const soldOut = { state: "sold-out" } as const
const photoId = (letter: string) => letter.repeat(32)
const black = { name: "Đen", hex: "#000000", hue: "den" } as const
const white = { name: "Trắng", hex: "#ffffff", hue: "kem" } as const
const oneSize = [{ name: "1m6", width: 160, depth: 80, height: 75 }]

let db: Db
let admin: Db
let count = 0

beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
  await db.insert(photo).values(
    ["a", "b", "c"].map((letter) => ({
      id: photoId(letter),
      width: 1200,
      height: 800,
      transparent: letter !== "c",
    }))
  )
})

const slugs = (pages: { slug: string }[]) => pages.map((page) => page.slug)

async function addCategory() {
  count += 1
  const slug = `loai-${count}`
  const [row] = await admin
    .insert(category)
    .values({ slug, name: `Loại ${count}`, position: 100 + count, tint: "sky" })
    .returning({ id: category.id })
  if (!row) throw new Error("no category")
  return { id: row.id, slug }
}

const mainPhoto = (colour: string | null, letter = "a") => ({
  photoId: photoId(letter),
  colour,
  role: "main" as const,
  alt: `Ảnh ${colour ?? "chung"}`,
  focusX: 50,
  focusY: 50,
  box: { x: 0, y: 0, width: 1000, height: 1000 },
})

const bare = (name: string, price: number): Partial<Product> => ({
  name,
  colours: [],
  sizes: oneSize,
  variants: [{ colour: null, size: "1m6", price, stock: inStock }],
  photos: [mainPhoto(null)],
})

const twoColours = (
  [blackPrice, blackStock]: [number, Product["variants"][number]["stock"]],
  [whitePrice, whiteStock]: [number, Product["variants"][number]["stock"]]
): Partial<Product> => ({
  colours: [white, black],
  sizes: oneSize,
  variants: [
    { colour: "Đen", size: "1m6", price: blackPrice, stock: blackStock },
    { colour: "Trắng", size: "1m6", price: whitePrice, stock: whiteStock },
  ],
  photos: [mainPhoto("Trắng", "a"), mainPhoto("Đen", "b")],
})

async function add(
  categoryId: number,
  values: Partial<Product>,
  state: "shown" | "draft" | "hidden" = "shown"
) {
  count += 1
  const id = await createProduct(
    db,
    { ...sampleProduct(categoryId), slug: `mon-${count}`, ...values },
    { userId: null, publish: state !== "draft", allowOpaqueMain: true }
  )
  if (typeof id === "string") throw new Error(id)
  if (state === "hidden")
    await db
      .update(product)
      .set({ hiddenAt: new Date() })
      .where(eq(product.id, id))
  return id
}

async function discount(percent: number, ...productIds: number[]) {
  const [row] = await db
    .insert(promotion)
    .values({
      name: "Giảm",
      percent,
      startsOn: "2027-01-10",
      endsOn: "2027-01-12",
    })
    .returning({ id: promotion.id })
  if (!row) throw new Error("no promotion")
  await db
    .insert(promotionProduct)
    .values(productIds.map((productId) => ({ promotionId: row.id, productId })))
}

async function addRoom(
  name: string,
  position: number,
  products: [id: number, inPhoto: boolean][],
  hiddenAt: Date | null = null
) {
  count += 1
  const slug = `phong-${count}`
  const [row] = await db
    .insert(room)
    .values({
      slug,
      name,
      photoId: photoId("c"),
      alt: name,
      position,
      hiddenAt,
    })
    .returning({ id: room.id })
  if (!row) throw new Error("no room")
  if (products.length > 0)
    await db.insert(roomProduct).values(
      products.map(([productId, inPhoto], index) => ({
        roomId: row.id,
        productId,
        inPhoto,
        position: index,
      }))
    )
  return slug
}

const list = (filter: Partial<ShopFilter>, at = now) =>
  listProducts(db, { page: 1, ...filter }, at)
const names = async (filter: Partial<ShopFilter>) =>
  (await list(filter)).items.map(({ name }) => name)

test("a draft or a hidden product shows nowhere, and no version or date leaves", async () => {
  const { id: categoryId, slug } = await addCategory()
  const other = await addCategory()
  const draft = await add(
    categoryId,
    { ...bare("Lộ nháp", million), bestSeller: true, slug: "lo-nhap" },
    "draft"
  )
  const hidden = await add(
    categoryId,
    { ...bare("Lộ ẩn", million), bestSeller: true, slug: "lo-an" },
    "hidden"
  )
  const alone = await add(other.id, bare("Lộ riêng", million), "hidden")
  const shown = await add(categoryId, {
    ...bare("Món hiện", 2 * million),
    bestSeller: true,
    slug: "mon-hien",
  })
  await discount(10, draft, hidden, alone, shown)
  const roomSlug = await addRoom("Phòng có món ẩn", 5, [
    [draft, true],
    [hidden, true],
    [shown, true],
    [alone, false],
  ])
  const hiddenRoom = await addRoom("Lộ phòng", 1, [[shown, true]], new Date())
  await db.insert(faq).values([
    { question: "Câu hiện", answer: "Có", position: 1 },
    { question: "Lộ câu", answer: "Có", position: 0, hiddenAt: new Date() },
  ])
  await db.insert(showroom).values([
    { name: "Showroom hiện", address: "Hà Nội", position: 1 },
    { name: "Lộ showroom", address: "X", position: 0, hiddenAt: new Date() },
  ])

  const content = {
    type: "doc" as const,
    content: [draft, hidden, alone, shown].map((productId) => ({
      type: "productCard" as const,
      attrs: { productId },
    })),
  }
  const addPost = (postSlug: string, title: string, publish: boolean) =>
    createPost(
      db,
      { ...samplePost, slug: postSlug, title, content },
      { userId: null, publish }
    )
  await addPost("lo-bai-nhap", "Lộ bài nháp", false)
  const hiddenPost = await addPost("lo-bai-an", "Lộ bài ẩn", true)
  await addPost("bai-hien", "Bài hiện", true)
  if (typeof hiddenPost === "string") throw new Error(hiddenPost)
  await setPostHidden(db, { id: hiddenPost, version: 1, isHidden: true }, null)

  expect(await readPost(db, "lo-bai-nhap", now)).toBeUndefined()
  expect(await readPost(db, "lo-bai-an", now)).toBeUndefined()
  expect(await readPost(db, "khong-co", now)).toBeUndefined()
  expect(await readPost(db, "\0", now)).toBeUndefined()
  const shownPost = await readPost(db, "bai-hien", now)
  expect(shownPost?.content).toMatchObject([
    { type: "productCard", product: { id: shown } },
  ])
  const posts = await listPosts(db, 1)
  expect(posts.total).toBe(1)
  const postText = JSON.stringify([shownPost, posts])
  expect(postText).toContain("Bài hiện")
  expect(postText).not.toMatch(/lộ |lo-nhap|lo-an|lo-bai/i)
  expect(postText).not.toMatch(/version|hiddenAt|position/)

  expect(await readShopProduct(db, "lo-nhap", now)).toBeUndefined()
  expect(await readShopProduct(db, "lo-an", now)).toBeUndefined()
  expect(await readShopProduct(db, "khong-co", now)).toBeUndefined()
  expect(await findProductId(db, "lo-nhap")).toBeUndefined()
  expect(await findProductId(db, "lo-an")).toBeUndefined()
  expect(await findProductId(db, "mon-hien")).toBe(shown)
  expect(await readRoom(db, hiddenRoom, now)).toBeUndefined()

  const listed = await list({ category: slug })
  expect(listed).toMatchObject({ total: 1, unfiltered: 1 })
  const inRoom = await readRoom(db, roomSlug, now)
  expect(inRoom).toMatchObject({ total: 1_800_000, isFrom: false, more: [] })
  expect(inRoom?.products.map(({ id }) => id)).toEqual([shown])
  const rooms = await listRooms(db)
  expect(rooms.find((item) => item.slug === roomSlug)?.count).toBe(1)
  expect(rooms.find((item) => item.slug === hiddenRoom)).toBeUndefined()
  const inRooms = await listProductIdsInRooms(db)
  expect(inRooms).toContain(shown)
  expect(inRooms).not.toContain(alone)
  const homeCandidates = await listHomeCandidates(db, now)
  expect(homeCandidates.map(({ id }) => id)).toContain(shown)
  expect(homeCandidates.map(({ id }) => id)).not.toContain(draft)
  expect(homeCandidates.map(({ id }) => id)).not.toContain(hidden)
  expect(homeCandidates.map(({ id }) => id)).not.toContain(alone)
  const categories = await listCategories(db)
  expect(categories.find((item) => item.slug === slug)?.count).toBe(1)
  expect(categories.find((item) => item.slug === other.slug)).toMatchObject({
    count: 0,
    photo: null,
  })
  const sitemap = await listSitemap(db)
  expect(slugs(sitemap.products)).toContain("mon-hien")
  expect(slugs(sitemap.posts)).toEqual(["bai-hien"])
  expect(sitemap.categories).toContain(slug)
  expect(sitemap.categories).not.toContain(other.slug)
  expect(slugs(sitemap.rooms)).toContain(roomSlug)
  expect(slugs(sitemap.rooms)).not.toContain(hiddenRoom)

  const everything = JSON.stringify([
    listed,
    inRoom,
    categories,
    sitemap,
    await list({ q: "Lộ" }),
    await list({ q: productCode(hidden) }),
    await list({ bestSeller: true }),
    await list({ onSale: true }),
    await listProductsById(db, [draft, hidden, alone, shown], now),
    await listSizes(db, [draft, hidden, alone, shown]),
    await readShopProduct(db, "mon-hien", now),
    await listHomeCandidates(db, now),
    await listRooms(db),
    await listShopFaqs(db),
    await listShowrooms(db),
  ])
  expect(everything).toContain("Câu hiện")
  expect(everything).toContain("Showroom hiện")
  expect(everything).not.toMatch(/lộ |lo-nhap|lo-an/i)
  expect(everything).not.toMatch(/version|publishedAt|hiddenAt|position/)
})

test("a sold-out variant counts for no price and no filter while another is for sale", async () => {
  const { id, slug } = await addCategory()
  await add(id, twoColours([4 * million, soldOut], [6 * million, inStock]))
  const [card] = (await list({ category: slug })).items
  expect(card).toMatchObject({
    price: 6 * million,
    isFrom: false,
    isSoldOut: false,
  })
  expect((await list({ category: slug, hue: "den" })).total).toBe(0)
  expect((await list({ category: slug, hue: "kem" })).total).toBe(1)
  expect(
    (await list({ category: slug, price: { from: 0, to: 5 * million } })).total
  ).toBe(0)
  expect((await list({ category: slug })).hues).toEqual([
    { hue: "kem", count: 1 },
  ])
})

test("one variant has to fit every filter, and the card shows its price and photo", async () => {
  const { id, slug } = await addCategory()
  await add(id, twoColours([6 * million, inStock], [4 * million, inStock]))
  const under5 = { from: 0, to: 5 * million }
  expect((await list({ category: slug })).items[0]).toMatchObject({
    price: 4 * million,
    isFrom: true,
    photo: { id: photoId("a") },
    colours: [
      { name: "Trắng", hex: "#ffffff", photo: { id: photoId("a") } },
      { name: "Đen", photo: { id: photoId("b") } },
    ],
  })
  const inBlack = await list({ category: slug, hue: "den" })
  expect(inBlack.items[0]).toMatchObject({
    price: 6 * million,
    isFrom: false,
    photo: { id: photoId("b") },
  })
  const both = await list({ category: slug, hue: "den", price: under5 })
  expect(both).toMatchObject({ items: [], total: 0, unfiltered: 1 })
  expect(both.hues).toEqual([
    { hue: "kem", count: 1 },
    { hue: "den", count: 0 },
  ])
})

test("a product that is all sold out shows its lowest price and stands last", async () => {
  const { id, slug } = await addCategory()
  await add(id, {
    ...twoColours([5 * million, soldOut], [7 * million, soldOut]),
    name: "Hết",
  })
  await add(id, bare("Đắt", 9 * million))
  await add(id, bare("Rẻ", 8 * million))
  expect((await list({ category: slug })).items.at(-1)).toMatchObject({
    name: "Hết",
    isSoldOut: true,
    price: 5 * million,
    isFrom: true,
  })
  expect(await names({ category: slug })).toEqual(["Đắt", "Rẻ", "Hết"])
  expect(await names({ category: slug, sort: "gia-tang" })).toEqual([
    "Rẻ",
    "Đắt",
    "Hết",
  ])
  expect(await names({ category: slug, sort: "gia-giam" })).toEqual([
    "Đắt",
    "Rẻ",
    "Hết",
  ])
  expect((await list({ category: slug, hue: "den" })).total).toBe(1)
})

test("the deepest discount comes first, and what is sold out last", async () => {
  const { id, slug } = await addCategory()
  const small = await add(id, bare("Giảm ít", 9 * million))
  const gone = await add(id, {
    ...bare("Hết", 9 * million),
    variants: [
      { colour: null, size: "1m6", price: 9 * million, stock: soldOut },
    ],
  })
  const large = await add(id, bare("Giảm nhiều", 2 * million))
  await add(id, bare("Giá gốc", 5 * million))
  await discount(10, small)
  await discount(50, gone)
  await discount(30, large)
  expect(await names({ category: slug, sort: "giam-sau" })).toEqual([
    "Giảm nhiều",
    "Giảm ít",
    "Giá gốc",
    "Hết",
  ])
})

test("a colour filter puts products first whose first colour fits", async () => {
  const { id, slug } = await addCategory()
  await add(id, {
    ...twoColours([2 * million, inStock], [2 * million, inStock]),
    name: "Đen là màu hai",
  })
  await add(id, {
    ...twoColours([2 * million, inStock], [2 * million, inStock]),
    colours: [black, white],
    name: "Đen là màu đầu",
  })
  expect(await names({ category: slug })).toEqual([
    "Đen là màu hai",
    "Đen là màu đầu",
  ])
  expect(await names({ category: slug, hue: "den" })).toEqual([
    "Đen là màu đầu",
    "Đen là màu hai",
  ])
})

test("categories come in their order, then products in theirs", async () => {
  const first = await addCategory()
  const second = await addCategory()
  const a = await add(second.id, { ...bare("Zeta sau", million) })
  const b = await add(first.id, { ...bare("Zeta giữa", million) })
  const c = await add(first.id, { ...bare("Zeta đầu", million) })
  await db.update(product).set({ position: 0 }).where(eq(product.id, c))
  const { items } = await list({ q: "zeta" })
  expect(items.map((item) => item.id)).toEqual([c, b, a])
})

test("a product without colours has a price, a photo and no colour filter", async () => {
  const { id, slug } = await addCategory()
  await add(id, bare("Gương", 3 * million))
  const { items, hues } = await list({ category: slug })
  expect(items[0]).toMatchObject({
    colours: [],
    photo: { id: photoId("a"), colourId: null, width: 1200, height: 800 },
    category: { slug, tint: "sky" },
  })
  expect(items[0]).not.toHaveProperty("oldPrice")
  expect(items[0]).not.toHaveProperty("percent")
  expect(hues).toEqual([])
})

test("a colour or a size without a variant is not shown, found, counted or pictured", async () => {
  const { id, slug } = await addCategory()
  const lilac = { name: "Tửlam", hex: "#8080c0", hue: "xanh" } as const
  await add(id, {
    ...twoColours([2 * million, inStock], [2 * million, inStock]),
    name: "Xôpha",
    slug: "thieu-phien-ban",
    colours: [lilac, black],
    sizes: [{ name: "2m", width: 200, depth: 80, height: 75 }, ...oneSize],
    variants: [
      { colour: "Đen", size: "1m6", price: 2 * million, stock: inStock },
    ],
    photos: [mainPhoto("Tửlam", "a"), mainPhoto("Đen", "b")],
  })
  const page = await readShopProduct(db, "thieu-phien-ban", now)
  expect(page).toMatchObject({
    colours: [{ name: "Đen" }],
    sizes: [{ name: "1m6" }],
    photo: { id: photoId("b") },
  })
  expect(page?.photos.map((item) => item.id)).toEqual([photoId("b")])
  expect(await names({ q: "xôpha tửlam" })).toEqual([])
  expect(await names({ q: "tulam" })).toEqual([])
  expect(await names({ q: "xôpha đen" })).toEqual(["Xôpha"])
  expect((await list({ category: slug })).hues).toEqual([
    { hue: "den", count: 1 },
  ])
  const shown = (await listCategories(db)).find((item) => item.slug === slug)
  expect(shown?.photo?.id).toBe(photoId("b"))
  const mapped = (await listSitemap(db)).products.find(
    (item) => item.slug === "thieu-phien-ban"
  )
  expect(mapped?.photos.map((item) => item.id)).toEqual([photoId("b")])
})

test("a first colour without a photo shows the same photo on the card and the page", async () => {
  const { id, slug } = await addCategory()
  await add(id, {
    ...twoColours([2 * million, inStock], [2 * million, inStock]),
    slug: "mau-dau-khong-anh",
    photos: [mainPhoto("Đen", "b")],
  })
  const [card] = (await list({ category: slug })).items
  const page = await readShopProduct(db, "mau-dau-khong-anh", now)
  expect(card?.photo?.id).toBe(photoId("b"))
  expect(page && pickVariant(page, {}).photos).toEqual([card?.photo])
})

test("a card names the colour that the page of the product opens by itself", async () => {
  const { id, slug } = await addCategory()
  await add(id, {
    ...twoColours([2 * million, inStock], [million, soldOut]),
    slug: "het-trang",
  })
  await add(id, {
    ...twoColours([2 * million, soldOut], [million, soldOut]),
    slug: "het-ca",
  })
  await add(id, {
    ...twoColours([2 * million, inStock], [million, inStock]),
    slug: "con-ca",
  })
  await add(id, { ...bare("Không màu", million), slug: "khong-mau" })
  const { items } = await list({ category: slug })
  const named = (item: (typeof items)[number]) =>
    item.colours.find((one) => one.id === item.openingColourId)?.name
  expect(
    Object.fromEntries(items.map((item) => [item.slug, named(item)]))
  ).toEqual({
    "het-trang": "Đen",
    "het-ca": "Trắng",
    "con-ca": "Trắng",
    "khong-mau": undefined,
  })
  await Promise.all(
    items.map(async (item) => {
      const page = await readShopProduct(db, item.slug, now)
      expect(page && pickVariant(page, {}).variant.colourId).toBe(
        item.openingColourId
      )
    })
  )
  const filtered = (await list({ category: slug, hue: "den" })).items.find(
    (item) => item.slug === "con-ca"
  )
  expect(filtered?.photo?.colourId).not.toBe(filtered?.openingColourId)
})

test("what a page shares follows its photo, and is missing without one", async () => {
  const { id, slug } = await addCategory()
  const empty = await addCategory()
  await add(id, { ...bare("Có ảnh", million), slug: "co-anh" })
  const plain = await add(id, { ...bare("Trơn", million), slug: "tron" })
  await admin.delete(productPhoto).where(eq(productPhoto.productId, plain))
  const shareOf = async (name: string) =>
    (await readShopProduct(db, name, now))?.sharePath
  const before = await shareOf("co-anh")
  expect(before).toMatch(/^\/anh\/chia-se\/san-pham\/co-anh-[0-9a-f]{8}\.jpg$/)
  expect(await shareOf("tron")).toBeNull()

  const kinds = await listCategories(db)
  const kindShare = (of: string) =>
    kinds.find((item) => item.slug === of)?.sharePath
  expect(kindShare(slug)).toMatch(/^\/anh\/chia-se\/danh-muc\/loai-/)
  expect(kindShare(empty.slug)).toBeNull()

  const roomSlug = await addRoom("Phòng gửi đi", 50, [])
  expect((await readRoom(db, roomSlug, now))?.sharePath).toMatch(
    /^\/anh\/chia-se\/theo-phong\/phong-/
  )

  await admin.update(category).set({ shape: "gem" }).where(eq(category.id, id))
  const after = await shareOf("co-anh")
  expect(after).not.toBe(before)

  const kindNow = (await listCategories(db)).find((item) => item.slug === slug)
  const shownRoom = await readRoom(db, roomSlug, now)
  const source = (kind: ShareKind, name: string) =>
    readShareSource(db, kind, name, now)
  expect(await source("san-pham", "co-anh")).toMatchObject({
    path: after,
    shape: "gem",
  })
  expect((await source("danh-muc", slug))?.path).toBe(kindNow?.sharePath)
  expect((await source("theo-phong", roomSlug))?.path).toBe(
    shownRoom?.sharePath
  )
  expect(await source("san-pham", "tron")).toBeUndefined()
  expect(await source("danh-muc", empty.slug)).toBeUndefined()
  await admin
    .update(product)
    .set({ hiddenAt: now })
    .where(eq(product.slug, "co-anh"))
  expect(await source("san-pham", "co-anh")).toBeUndefined()
  await Promise.all(
    shareKinds.map(async (kind) =>
      expect(await source(kind, "khong-co")).toBeUndefined()
    )
  )
})

test("the sitemap knows the last write of a product and all its photos", async () => {
  const { id } = await addCategory()
  const edited = await add(id, {
    ...twoColours([2 * million, inStock], [million, inStock]),
    slug: "co-sua",
  })
  await add(id, { ...bare("Để yên", million), slug: "de-yen" })
  const read = async (slug: string) =>
    (await listSitemap(db)).products.find((item) => item.slug === slug)
  const [before, still] = [await read("co-sua"), await read("de-yen")]
  expect(before?.updatedAt).toBeInstanceOf(Date)
  expect(before?.photos.length).toBeGreaterThan(1)
  await updateProductPrices(
    db,
    { id: edited, version: 1, update: { mode: "all", price: 8 * million } },
    null
  )
  const after = await read("co-sua")
  expect(after?.updatedAt?.getTime()).toBeGreaterThan(
    before?.updatedAt?.getTime() ?? Infinity
  )
  await discount(10, edited)
  expect(await read("co-sua")).toEqual(after)
  expect(await read("de-yen")).toEqual(still)
})

test("a promotion runs by the days of Vietnam, on the card and on the page alike", async () => {
  const { id, slug } = await addCategory()
  const sofa = await add(id, {
    ...twoColours([5_555_000, inStock], [9 * million, inStock]),
    slug: "giam-gia",
  })
  await add(id, bare("Không giảm", million))
  await discount(10, sofa)
  const before = new Date("2027-01-09T23:59:59+07:00")
  const start = new Date("2027-01-10T00:00:00+07:00")
  const end = new Date("2027-01-12T23:59:59+07:00")
  const after = new Date("2027-01-13T00:00:00+07:00")
  const onSale = (at: Date) => list({ category: slug, onSale: true }, at)

  expect((await onSale(before)).total).toBe(0)
  expect((await onSale(after)).total).toBe(0)
  const [first] = (await onSale(start)).items
  expect(first).toMatchObject({
    price: 4_999_000,
    oldPrice: 5_555_000,
    percent: 10,
  })
  expect((await onSale(end)).items[0]).toEqual(first)

  const page = await readShopProduct(db, "giam-gia", start)
  expect(page).toMatchObject({ price: 4_999_000, oldPrice: 5_555_000 })
  expect(
    page?.variants.map(({ price, oldPrice, percent }) => [
      price,
      oldPrice,
      percent,
    ])
  ).toEqual([
    [8_100_000, 9 * million, 10],
    [4_999_000, 5_555_000, 10],
  ])
  expect(await readShopProduct(db, "giam-gia", after)).toMatchObject({
    price: 5_555_000,
  })
})

test("a discount that rounding eats up is no discount", async () => {
  const { id, slug } = await addCategory()
  const cheap = await add(id, bare("Rẻ nhất", 1000))
  await discount(10, cheap)
  expect((await list({ category: slug, onSale: true })).total).toBe(0)
  expect((await list({ category: slug })).items[0]).not.toHaveProperty(
    "oldPrice"
  )
})

test("price ranges follow the goods and count what the other filter leaves", async () => {
  const { id, slug } = await addCategory()
  await Array.fromAsync([2, 3, 9, 14, 21, 38, 40], (price) =>
    add(
      id,
      twoColours(
        [price * million, inStock],
        [price * million, price < 10 ? inStock : soldOut]
      )
    )
  )
  const all = await list({ category: slug })
  expect(all.prices.length).toBeGreaterThan(1)
  expect(all.prices.every((range) => range.count > 0)).toBe(true)
  expect(all.prices.reduce((sum, range) => sum + range.count, 0)).toBe(7)

  const inWhite = await list({ category: slug, hue: "kem" })
  expect(inWhite.prices.map(({ range }) => range)).toEqual(
    all.prices.map(({ range }) => range)
  )
  expect(inWhite.prices.reduce((sum, range) => sum + range.count, 0)).toBe(3)
  await Promise.all(
    inWhite.prices.map(async ({ range, count: expected }) => {
      const { total } = await list({ category: slug, hue: "kem", price: range })
      expect(total).toBe(expected)
    })
  )
  const [lowest] = all.prices
  const picked = await list({ category: slug, price: lowest?.range })
  expect(picked.total).toBe(lowest?.count)
  expect(picked.prices).toEqual(all.prices)
})

test("a range has its lower end and not its upper end", async () => {
  const { id, slug } = await addCategory()
  await add(id, bare("Năm", 5 * million))
  await add(id, bare("Mười", 10 * million))
  expect(
    await names({
      category: slug,
      price: { from: 5 * million, to: 10 * million },
    })
  ).toEqual(["Năm"])
})

test("a page has 24 products, and one past the end is empty with the right total", async () => {
  const { id, slug } = await addCategory()
  await Array.fromAsync({ length: 25 }, (_, index) =>
    add(id, bare(`Ghế ${index}`, million))
  )
  const first = await list({ category: slug })
  const second = await list({ category: slug, page: 2 })
  expect(first.items).toHaveLength(24)
  expect(second.items.map(({ name }) => name)).toEqual(["Ghế 24"])
  await Promise.all(
    [3, 99_999_999_999, 1e300].map(async (page) =>
      expect(await list({ category: slug, page })).toMatchObject({
        items: [],
        total: 25,
        unfiltered: 25,
      })
    )
  )
})

test("an odd page is the first page, or an empty one", async () => {
  const { id, slug } = await addCategory()
  await add(id, bare("Một", million))
  const totals = async (page: number) => {
    const { items, total } = await list({ category: slug, page })
    return [items.length, total]
  }
  expect(await Promise.all([0, -1, -1e300, 0.5, 1.5, NaN].map(totals))).toEqual(
    Array.from({ length: 6 }, () => [1, 1])
  )
  expect(await Promise.all([2.5, 2 ** 53, Infinity].map(totals))).toEqual(
    Array.from({ length: 3 }, () => [0, 1])
  )
})

test("an address or a number that cannot exist finds nothing", async () => {
  const { id, slug } = await addCategory()
  const real = await add(id, bare("Có thật", million))
  const odd = [0, -1, 1.5, NaN, Infinity, 2 ** 31, 1e300]
  const cards = await listProductsById(db, [...odd, real], now)
  expect(cards.map((card) => card.id)).toEqual([real])
  const strange = "a\0b"
  expect(await readShopProduct(db, strange, now)).toBeUndefined()
  expect(await readRoom(db, strange, now)).toBeUndefined()
  expect((await list({ category: strange })).total).toBe(0)
  expect((await list({ category: slug, price: { from: NaN } })).total).toBe(0)
})

test("the sizes of shown goods come in their order, without a size nobody sells", async () => {
  const { id } = await addCategory()
  const sizes = [
    { name: "2m", width: 200, depth: 80, height: 75 },
    { name: "3m", width: 300, depth: 80, height: 75 },
    ...oneSize,
  ]
  const variants = ["2m", "1m6"].map((size) => ({
    colour: null,
    size,
    price: million,
    stock: inStock,
  }))
  const shown = await add(id, { ...bare("Hiện", million), sizes, variants })
  const hidden = await add(id, bare("Ẩn", million), "hidden")
  const draft = await add(id, bare("Nháp", million), "draft")
  expect(await listSizes(db, [shown, hidden, draft, 2 ** 31, NaN])).toEqual([
    { productId: shown, width: 200, depth: 80, height: 75 },
    { productId: shown, width: 160, depth: 80, height: 75 },
  ])
  expect(await listSizes(db, [])).toEqual([])
})

test("odd numbers in a filter are an empty answer, not a failure", async () => {
  const { slug } = await addCategory()
  await Promise.all(
    [
      { price: { from: 10, to: 5 } },
      { price: { from: 1e97 } },
      { price: { from: 0.5, to: 0.7 } },
      { category: "khong-co" },
      { q: `ghế dưới ${"9".repeat(80)} triệu`, category: "khong-co" },
      { q: "" },
    ].map(async (filter) =>
      expect(await list({ category: slug, ...filter })).toEqual({
        items: [],
        total: 0,
        unfiltered: 0,
        hues: [],
        prices: [],
      })
    )
  )
})

test("saved products come in the order asked for, once each, 200 at most", async () => {
  const { id } = await addCategory()
  const a = await add(id, bare("A", million))
  const b = await add(id, bare("B", million))
  const cards = await listProductsById(db, [b, 999_999, a, b], now)
  expect(cards.map((card) => card.id)).toEqual([b, a])
  expect(await listProductsById(db, [], now)).toEqual([])
  const many = Array.from({ length: 200 }, (_, index) => 500_000 + index)
  expect(await listProductsById(db, [...many, a], now)).toEqual([])
})

test("a product page has its stock, its photos and at most four of its kind", async () => {
  const { id } = await addCategory()
  const sofa = await add(id, { slug: "trang-mon" })
  const others = await Array.fromAsync({ length: 5 }, (_, index) =>
    add(id, bare(`Cùng loại ${index}`, million))
  )
  const page = await readShopProduct(db, "trang-mon", now)
  expect(page).toMatchObject({
    id: sofa,
    code: productCode(sofa),
    description: "Ngồi êm.",
    specs: [{ label: "Bảo hành", value: "2 năm" }],
    customSize: true,
    price: 5 * million,
    isFrom: true,
    sizes: [
      { name: "1m6", width: 160, depth: 80, height: 75 },
      { name: "1m8" },
    ],
    photos: [
      { role: "main", alt: "Sofa An màu nâu", focusX: 40, focusY: 60 },
      { role: "extra", colourId: null, box: null },
    ],
  })
  const [brown, cream] = page?.colours ?? []
  const [small, large] = page?.sizes ?? []
  expect(
    page?.variants.map(({ colourId, sizeId, stock, leadDays }) => [
      colourId,
      sizeId,
      stock,
      leadDays,
    ])
  ).toEqual([
    [brown?.id, small?.id, "in-stock", undefined],
    [brown?.id, large?.id, "made-to-order", { min: 10, max: 15 }],
    [cream?.id, small?.id, "sold-out", undefined],
  ])
  expect(page?.related.map((card) => card.id)).toEqual(others.slice(0, 4))
  expect(page?.kindTotal).toBe(others.length + 1)
})

test("a category is shown by its first product with a cut-out photo", async () => {
  const { id, slug } = await addCategory()
  await add(id, {
    ...bare("Chỉ có ảnh phòng", million),
    photos: [{ ...mainPhoto(null, "c"), box: null }],
  })
  await add(id, twoColours([million, inStock], [million, inStock]))
  const found = (await listCategories(db)).find((item) => item.slug === slug)
  expect(found).toMatchObject({
    tint: "sky",
    count: 2,
    photo: { id: photoId("a"), alt: "Ảnh Trắng" },
  })
})

test("a room has what is in its photo, a sum, and more; no name means the first", async () => {
  const { id } = await addCategory()
  const table = await add(id, bare("Bàn", 3 * million))
  const lamp = await add(
    id,
    twoColours([million, inStock], [2 * million, inStock])
  )
  const extra = await add(id, bare("Kệ", 5 * million))
  const slug = await addRoom("Phòng khách", -5, [
    [lamp, true],
    [extra, false],
    [table, true],
  ])
  const found = await readRoom(db, undefined, now)
  expect(found).toMatchObject({
    slug,
    name: "Phòng khách",
    photo: { id: photoId("c"), alt: "Phòng khách", width: 1200, focusX: 50 },
    total: 4 * million,
    isFrom: true,
  })
  expect(found?.products.map((card) => card.id)).toEqual([lamp, table])
  expect(found?.more.map((card) => card.id)).toEqual([extra])
  await db
    .update(variant)
    .set({ stock: "sold-out" })
    .where(eq(variant.productId, lamp))
  const withoutLamp = await readRoom(db, slug, now)
  expect(withoutLamp).toMatchObject({ total: 3 * million, isFrom: false })
  expect(withoutLamp?.products.map((card) => card.id)).toEqual([lamp, table])
  await db
    .update(variant)
    .set({ stock: "sold-out" })
    .where(eq(variant.productId, table))
  expect(await readRoom(db, slug, now)).toMatchObject({
    total: null,
    isFrom: false,
  })
  expect((await listRooms(db))[0]).toMatchObject({ slug, name: "Phòng khách" })
  expect(await readRoom(db, "khong-co", now)).toBeUndefined()
})

test("listCartProducts returns live discounted variants and hides drafts and hidden items", async () => {
  const { id } = await addCategory()
  const shown = await add(
    id,
    twoColours([5 * million, inStock], [6 * million, soldOut])
  )
  const draft = await add(id, bare("Nháp", 2 * million), "draft")
  const hidden = await add(id, bare("Ẩn", 2 * million), "hidden")
  const [sale] = await admin
    .insert(promotion)
    .values({
      name: "Sale giỏ",
      percent: 20,
      startsOn: "2027-01-01",
      endsOn: "2027-01-31",
    })
    .returning({ id: promotion.id })
  if (!sale) throw new Error("no sale")
  await admin
    .insert(promotionProduct)
    .values({ promotionId: sale.id, productId: shown })

  const items = await listCartProducts(db, [hidden, shown, draft, shown], now)
  expect(items.map((item) => item.id)).toEqual([shown])
  expect(items[0]?.code).toBe(productCode(shown))
  expect(items[0]?.colours.map((c) => c.name)).toEqual(["Trắng", "Đen"])
  expect(items[0]?.variants.map((v) => [v.price, v.oldPrice, v.stock])).toEqual(
    [
      [4_800_000, 6_000_000, "sold-out"],
      [4_000_000, 5_000_000, "in-stock"],
    ]
  )
})
