import { eq, sql } from "drizzle-orm"
import { beforeAll, expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import type { Db } from "../client.server.ts"
import type { Product } from "../product.ts"
import { updateProductPricesSchema } from "../product.ts"
import {
  createProduct,
  listAdminProducts,
  listCategories,
  publishProduct,
  readAdminProduct,
  readProduct,
  restoreProduct,
  saveProduct,
  setProductHidden,
  updateProductPrices,
} from "../products.server.ts"
import {
  photo,
  product as productTable,
  promotion,
  promotionProduct,
  revision,
  variant,
} from "../schema.server.ts"
import { readShopProduct } from "../shop.server.ts"
import { prepareSample, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

let db: Db
let admin: Db
let sample: Product
let count = 0

beforeAll(async () => {
  const databases = await createTestDb()
  db = databases.db
  admin = databases.admin
  sample = sampleProduct(await prepareSample(admin))
})

async function create(publish = false) {
  count += 1
  const product = { ...sample, slug: `sofa-${count}` }
  const id = await createProduct(db, product, { userId: null, publish })
  if (typeof id === "string") throw new Error(id)
  return { id, product }
}

async function read(id: number) {
  const found = await readProduct(db, id)
  if (!found) throw new Error(`no product ${id}`)
  return found
}

const variantIds = async (id: number) => {
  const rows = await db.select().from(variant).where(eq(variant.productId, id))
  return rows.map((row) => row.id).toSorted((a, b) => a - b)
}

function withoutIds(product: Product) {
  const copy = structuredClone(product)
  for (const option of [...copy.colours, ...copy.sizes]) delete option.id
  return copy
}

test("a product reads back as it was written", async () => {
  const { id, product } = await create()
  const found = await read(id)
  expect(found.version).toBe(1)
  expect(found.publishedAt).toBeNull()
  expect(withoutIds(found.product)).toEqual(product)
})

test("an unknown product is not found", async () => {
  expect(await readProduct(db, 999_999)).toBeUndefined()
})

test("a save on an old version changes nothing", async () => {
  const { id, product } = await create()
  const next = { ...product, name: "Mới" }
  expect(await saveProduct(db, id, 1, next, null)).toBe(2)
  const before = await read(id)
  expect(
    await saveProduct(db, id, 1, { ...product, name: "Cũ", photos: [] }, null)
  ).toBe("stale")
  expect(await read(id)).toEqual(before)
})

test("one of two saves at the same time wins", async () => {
  const { id } = await create()
  const { product } = await read(id)
  const round = async (version: number): Promise<void> => {
    const results = await Promise.all(
      ["a", "b"].map((name) =>
        saveProduct(db, id, version, { ...product, name }, null)
      )
    )
    expect(new Set(results)).toEqual(new Set([version + 1, "stale"]))
    const saved = await read(id)
    expect(saved.product.name).toBe(results[0] === "stale" ? "b" : "a")
    if (version < 20) await round(version + 1)
  }
  await round(1)
})

const swap = (name: string | null) => (name === "Nâu" ? "Kem" : "Nâu")

test("what stays keeps its id when names swap and prices change", async () => {
  const { id } = await create()
  const { product } = await read(id)
  const ids = await variantIds(id)
  const next = structuredClone(product)
  for (const colour of next.colours) colour.name = swap(colour.name)
  for (const size of next.sizes) size.name += " mới"
  for (const row of next.variants) {
    row.colour = swap(row.colour)
    row.size += " mới"
    row.price += 1000
  }
  for (const pic of next.photos) pic.colour = pic.colour && swap(pic.colour)
  expect(await saveProduct(db, id, 1, next, null)).toBe(2)
  expect((await read(id)).product).toEqual(next)
  expect(await variantIds(id)).toEqual(ids)
})

test("a save can remove a colour, and a restore brings it back", async () => {
  const { id } = await create()
  const { product } = await read(id)
  const less = {
    ...product,
    name: "Sofa một màu",
    colours: product.colours.filter(({ name }) => name === "Kem"),
    variants: product.variants.filter(({ colour }) => colour === "Kem"),
    photos: [],
  }
  await saveProduct(db, id, 1, less, null)
  expect((await read(id)).product).toEqual(less)

  expect(await restoreProduct(db, id, 2, 1, null)).toBe(3)
  const restored = (await read(id)).product
  expect(withoutIds(restored)).toEqual(withoutIds(product))
  expect(restored.colours[1]?.id).toBe(product.colours[1]?.id)
  expect(restored.sizes).toEqual(product.sizes)

  expect(await restoreProduct(db, id, 3, 2, null)).toBe(4)
  expect((await read(id)).product).toEqual(less)
  expect(await restoreProduct(db, id, 3, 1, null)).toBe("stale")
  expect(await restoreProduct(db, id, 4, 9, null)).toBe("unreadable")
})

const isNew = (now: { id?: number }[], old: { id?: number }[]) =>
  now.map((row) => !old.some((other) => other.id === row.id))

test("a restore gives what it makes again new ids, and keeps the ids of the rest", async () => {
  const { id } = await create()
  const { product } = await read(id)
  const rowsOf = async () => (await readAdminProduct(db, id))?.variantRows ?? []
  const before = await rowsOf()
  const less = {
    ...product,
    colours: product.colours.filter(({ name }) => name === "Kem"),
    sizes: product.sizes.filter(({ name }) => name === "1m6"),
    variants: product.variants.filter(({ colour }) => colour === "Kem"),
    photos: [],
  }
  expect(await saveProduct(db, id, 1, less, null)).toBe(2)
  expect((await read(id)).product).toEqual(less)
  const kept = await rowsOf()
  expect(kept).toEqual(before.filter(({ colour }) => colour === "Kem"))

  expect(await restoreProduct(db, id, 2, 1, null)).toBe(3)
  const restored = (await read(id)).product
  expect(withoutIds(restored)).toEqual(withoutIds(product))
  expect(isNew(restored.colours, product.colours)).toEqual([true, false])
  expect(isNew(restored.sizes, product.sizes)).toEqual([false, true])
  const after = await rowsOf()
  expect(
    after.map((row) => [row.colour, row.size, isNew([row], before)[0]])
  ).toEqual([
    ["Nâu", "1m6", true],
    ["Kem", "1m6", false],
    ["Nâu", "1m8", true],
  ])
})

test("a colour taken from another product becomes a new one", async () => {
  const mine = await create()
  const theirs = await create()
  const before = await read(theirs.id)
  const next = { ...mine.product, colours: before.product.colours }
  await saveProduct(db, mine.id, 1, next, null)
  expect(await read(theirs.id)).toEqual(before)
  expect(withoutIds((await read(mine.id)).product)).toEqual(withoutIds(next))
})

test("every save leaves one full revision", async () => {
  const { id, product } = await create()
  const first = await read(id)
  await saveProduct(db, id, 1, { ...product, name: "Mới" }, null)
  const rows = await db
    .select()
    .from(revision)
    .where(eq(revision.entityId, id))
    .orderBy(revision.version)
  expect(rows.map(({ version, data }) => ({ version, data }))).toEqual([
    { version: 1, data: first.product },
    { version: 2, data: (await read(id)).product },
  ])
})

test("the address changes as a draft and is fixed once published", async () => {
  const draft = await create()
  await saveProduct(db, draft.id, 1, { ...sample, slug: "nhap-doi" }, null)
  expect((await read(draft.id)).product.slug).toBe("nhap-doi")

  const live = await create(true)
  await saveProduct(db, live.id, 1, { ...sample, slug: "da-ban-doi" }, null)
  expect((await read(live.id)).product.slug).toBe(live.product.slug)
})

test("a failed save leaves nothing behind", async () => {
  const { id, product } = await create()
  const before = await read(id)
  const photos = structuredClone(product.photos)
  for (const pic of photos) pic.photoId = "b".repeat(32)
  await expect(
    saveProduct(db, id, 1, { ...product, name: "Hỏng", photos }, null)
  ).rejects.toThrow("product_photo")
  expect(await read(id)).toEqual(before)
})

test("a read during a save gives one whole version", async () => {
  const { id } = await create()
  const before = await read(id)
  const next = structuredClone(before.product)
  for (const colour of next.colours) colour.name += " mới"
  for (const row of next.variants) row.colour += " mới"
  for (const pic of next.photos) pic.colour &&= `${pic.colour} mới`

  const reading = await admin.transaction(async (tx) => {
    await tx.execute(sql`lock table ${variant} in access exclusive mode`)
    const result = Promise.allSettled([read(id)])
    await vi.waitFor(async () => {
      const waiting = await admin.execute(
        "select 1 from pg_locks where not granted and database = (select oid from pg_database where datname = current_database())"
      )
      expect(waiting.rows).toHaveLength(1)
    })
    await saveProduct(tx, id, 1, next, null)
    return { result }
  })
  expect(await reading.result).toEqual([{ status: "fulfilled", value: before }])
  expect((await read(id)).product).toEqual(next)
})

test("an address of another product is refused", async () => {
  const first = await create()
  const second = await create()
  const before = await read(second.id)
  const taken = { ...second.product, slug: first.product.slug }
  expect(await saveProduct(db, second.id, 1, taken, null)).toBe("slug-taken")
  expect(await read(second.id)).toEqual(before)
  expect(await createProduct(db, taken, { userId: null, publish: false })).toBe(
    "slug-taken"
  )
})

test("a restored draft keeps the address it has now", async () => {
  const { id, product } = await create()
  await saveProduct(db, id, 1, { ...product, slug: "da-doi" }, null)
  await createProduct(db, product, { userId: null, publish: false })
  expect(await restoreProduct(db, id, 2, 1, null)).toBe(3)
  expect((await read(id)).product.slug).toBe("da-doi")
})

test("a published product keeps a main photo, a draft needs none", async () => {
  const draft = await create()
  const bare = { ...draft.product, photos: [] }
  expect(await saveProduct(db, draft.id, 1, bare, null)).toBe(2)

  const live = await create(true)
  const before = await read(live.id)
  const photos = live.product.photos.filter(({ role }) => role === "extra")
  expect(
    await saveProduct(db, live.id, 1, { ...live.product, photos }, null)
  ).toBe("no-main-photo")
  expect(await read(live.id)).toEqual(before)
  expect(
    await createProduct(
      db,
      { ...bare, slug: "khong-anh" },
      { userId: null, publish: true }
    )
  ).toBe("no-main-photo")
})

test("saving removes only dropped options by id, never by a temporary prefix", async () => {
  const { id } = await create()
  const { product } = await read(id)
  const [firstColour, secondColour] = product.colours
  const firstId = firstColour?.id
  const secondId = secondColour?.id
  if (
    !firstColour ||
    !secondColour ||
    firstId === undefined ||
    secondId === undefined
  ) {
    throw new Error("no id")
  }
  await admin.$client.query("update colour set name = $1 where id = $2", [
    `\u0001${secondId}`,
    firstId,
  ])
  const withTab = {
    ...product,
    description: "Chất liệu\tGỗ sồi\nBảo hành\t24 tháng",
  }
  expect(await saveProduct(db, id, 1, withTab, null)).toBe(2)
  expect((await read(id)).product.description).toBe(withTab.description)

  const controlColour: Product = {
    ...structuredClone(product),
    slug: "ky-tu-tam",
    colours: [
      { ...firstColour, id: undefined, name: "\u0001Nâu" },
      { ...secondColour, id: undefined, name: "\u0001Kem" },
    ],
  }
  for (const row of controlColour.variants) {
    row.colour = row.colour === "Nâu" ? "\u0001Nâu" : "\u0001Kem"
  }
  for (const pic of controlColour.photos) {
    if (pic.colour) {
      pic.colour = pic.colour === "Nâu" ? "\u0001Nâu" : "\u0001Kem"
    }
  }
  const error: unknown = await createProduct(db, controlColour, {
    userId: null,
    publish: false,
  }).catch((reason: unknown) => reason)
  expect(error).toBeInstanceOf(z.core.$ZodError)

  const plainVariant = {
    colour: null,
    size: "1m6",
    price: 5000,
    stock: { state: "in-stock" as const },
  }
  const plain: Product = {
    ...sample,
    slug: "khong-mau",
    colours: [],
    variants: [plainVariant],
    photos: [],
  }
  const plainId = await createProduct(db, plain, {
    userId: null,
    publish: false,
  })
  if (typeof plainId === "string") throw new Error(plainId)
  const plainVariants = await variantIds(plainId)
  expect(
    await saveProduct(
      db,
      plainId,
      1,
      {
        ...plain,
        variants: [{ ...plainVariant, price: 6000 }],
      },
      null
    )
  ).toBe(2)
  expect(await variantIds(plainId)).toEqual(plainVariants)

  const live = await create(true)
  await admin.$client.query(
    "insert into revision (entity, entity_id, version, action, data) values ('product', $1, 9, 'saved', $2::jsonb)",
    [live.id, JSON.stringify({ ...live.product, photos: [] })]
  )
  const beforeLive = await read(live.id)
  expect(await restoreProduct(db, live.id, 1, 9, null)).toBe("no-main-photo")
  expect(await read(live.id)).toEqual(beforeLive)
})

test("publish guards check main photo first, then transparency, unless allowOpaqueMain is set", async () => {
  const opaqueId = "c".repeat(32)
  await admin
    .insert(photo)
    .values({ id: opaqueId, width: 800, height: 600, transparent: false })
    .onConflictDoNothing()

  const opaqueMain: Product = {
    ...sample,
    slug: "anh-duc-1",
    photos: [
      {
        photoId: opaqueId,
        colour: "Nâu",
        role: "main",
        alt: "Ảnh phòng",
        focusX: 50,
        focusY: 50,
        box: null,
      },
    ],
  }
  const noMain: Product = { ...sample, slug: "khong-anh-chinh", photos: [] }

  expect(await createProduct(db, noMain, { userId: null, publish: true })).toBe(
    "no-main-photo"
  )
  expect(
    await createProduct(db, opaqueMain, { userId: null, publish: true })
  ).toBe("no-cutout-main-photo")

  const sampleId = await createProduct(
    db,
    { ...opaqueMain, slug: "mau-anh-duc" },
    { userId: null, publish: true, allowOpaqueMain: true }
  )
  expect(typeof sampleId).toBe("number")

  const draftId = await createProduct(db, opaqueMain, {
    userId: null,
    publish: false,
  })
  if (typeof draftId === "string") throw new Error(draftId)
  expect(await publishProduct(db, draftId, 1, null)).toBe(
    "no-cutout-main-photo"
  )
  expect(
    await saveProduct(
      db,
      draftId,
      1,
      sample.slug ? { ...sample, slug: opaqueMain.slug } : opaqueMain,
      null,
      {
        publish: true,
      }
    )
  ).toBe(2)
  expect(await publishProduct(db, draftId, 2, null)).toBe("unchanged")

  const revs = await db
    .select({ action: revision.action, version: revision.version })
    .from(revision)
    .where(eq(revision.entityId, draftId))
    .orderBy(revision.version)
  expect(revs).toEqual([
    { version: 1, action: "created" },
    { version: 2, action: "published" },
  ])
})

test("a product on sale with only a room photo can still be edited, and shows the edit", async () => {
  const opaqueId = "d".repeat(32)
  await admin
    .insert(photo)
    .values({ id: opaqueId, width: 800, height: 600, transparent: false })
  const [main] = sample.photos
  if (!main) throw new Error("no photo")
  const values: Product = {
    ...sample,
    slug: "chi-co-anh-phong",
    photos: [{ ...main, photoId: opaqueId, box: null }],
  }
  const id = await createProduct(db, values, {
    userId: null,
    publish: true,
    allowOpaqueMain: true,
  })
  if (typeof id === "string") throw new Error(id)
  const { product } = await read(id)
  expect(
    await saveProduct(db, id, 1, { ...product, name: "Đã sửa" }, null)
  ).toBe(2)
  const shown = await readShopProduct(db, values.slug, new Date())
  expect(shown).toMatchObject({
    name: "Đã sửa",
    photo: { id: opaqueId, transparent: false },
  })
})

test("a draft that has lost its variants is not published", async () => {
  const { id } = await create()
  await admin.delete(variant).where(eq(variant.productId, id))
  expect(await publishProduct(db, id, 1, null)).toBe("no-variant")
  const [row] = await db
    .select()
    .from(productTable)
    .where(eq(productTable.id, id))
  expect(row).toMatchObject({ publishedAt: null, version: 1 })
})

test("setProductHidden records hidden and shown revisions and rejects unchanged", async () => {
  const { id } = await create(true)
  expect(
    await setProductHidden(db, { id, version: 1, isHidden: false }, null)
  ).toBe("unchanged")
  expect(
    await setProductHidden(db, { id, version: 1, isHidden: true }, null)
  ).toBe(2)
  expect((await read(id)).hiddenAt).not.toBeNull()
  expect(
    await setProductHidden(db, { id, version: 2, isHidden: true }, null)
  ).toBe("unchanged")
  expect(
    await setProductHidden(db, { id, version: 2, isHidden: false }, null)
  ).toBe(3)
  expect((await read(id)).hiddenAt).toBeNull()
})

test("updateProductPrices updates all prices preserving stock or specific owned variants", async () => {
  const { id } = await create()
  const other = await create()
  const detail = await readAdminProduct(db, id)
  const otherDetail = await readAdminProduct(db, other.id)
  if (!detail || !otherDetail) throw new Error("missing detail")

  expect(
    await updateProductPrices(
      db,
      { id, version: 1, update: { mode: "all", price: 7_500_000 } },
      null
    )
  ).toBe(2)
  const afterAll = await readAdminProduct(db, id)
  expect(afterAll?.variantRows.map((v) => v.price)).toEqual([
    7_500_000, 7_500_000, 7_500_000,
  ])
  expect(afterAll?.variantRows.map((v) => v.stock)).toEqual(
    detail.variantRows.map((v) => v.stock)
  )

  const foreignVariant = otherDetail.variantRows[0]
  if (!foreignVariant) throw new Error("no variant")
  expect(
    await updateProductPrices(
      db,
      {
        id,
        version: 2,
        update: {
          mode: "variants",
          variants: [
            {
              id: foreignVariant.id,
              price: 1_000_000,
              stock: { state: "in-stock" },
            },
          ],
        },
      },
      null
    )
  ).toBe("not-found")

  const ownFirst = afterAll?.variantRows[0]
  if (!ownFirst) throw new Error("no own variant")
  expect(
    await updateProductPrices(
      db,
      {
        id,
        version: 2,
        update: {
          mode: "variants",
          variants: [
            {
              id: ownFirst.id,
              price: 8_000_000,
              stock: { state: "made-to-order", minDays: 5, maxDays: 9 },
            },
          ],
        },
      },
      null
    )
  ).toBe(3)
  expect(
    await updateProductPrices(
      db,
      { id, version: 2, update: { mode: "all", price: 9_000_000 } },
      null
    )
  ).toBe("stale")
  const updated = await readAdminProduct(db, id)
  expect(updated?.variantRows.find((v) => v.id === ownFirst.id)).toMatchObject({
    price: 8_000_000,
    stock: { state: "made-to-order", minDays: 5, maxDays: 9 },
  })
})

test("listCategories, listAdminProducts and readAdminProduct handle search, codes, filters and active sales", async () => {
  const categories = await listCategories(db)
  expect(categories.some((c) => c.slug === "sofa")).toBe(true)

  count += 1
  const specialSlug = `ban-dep-${count}`
  const specialId = await createProduct(
    db,
    {
      ...sample,
      slug: specialSlug,
      name: "Bàn Đẹp Đặc Biệt",
      material: "Gỗ óc chó",
    },
    { userId: null, publish: true }
  )
  if (typeof specialId === "string") throw new Error(specialId)

  const [promo] = await admin
    .insert(promotion)
    .values({
      name: "Giảm thử",
      percent: 10,
      startsOn: sql`(now() at time zone 'Asia/Ho_Chi_Minh')::date - 1`,
      endsOn: sql`(now() at time zone 'Asia/Ho_Chi_Minh')::date + 1`,
    })
    .returning({ id: promotion.id })
  if (!promo) throw new Error("no promo")
  await admin
    .insert(promotionProduct)
    .values({ promotionId: promo.id, productId: specialId })

  const byAccent = await listAdminProducts(db, {
    q: "ban dep dac",
    category: "sofa",
    status: "published",
    page: 1,
  })
  expect(byAccent.items.map((i) => i.id)).toEqual([specialId])
  expect(byAccent.items[0]?.hasActiveSale).toBe(true)
  expect(byAccent.items[0]?.minPrice).toBe(5_000_000)
  expect(byAccent.items[0]?.maxPrice).toBe(6_000_000)

  const code = `KL-${String(specialId).padStart(4, "0")}`
  const byCode = await listAdminProducts(db, {
    q: code.toLowerCase(),
    category: "",
    status: "all",
    page: 1,
  })
  expect(byCode.items.map((i) => i.id)).toContain(specialId)

  const wild = await listAdminProducts(db, {
    q: "%_\\",
    category: "",
    status: "all",
    page: 1,
  })
  expect(wild.items).toEqual([])

  const overflow = await listAdminProducts(db, {
    q: "99999999999",
    category: "",
    status: "all",
    page: 1,
  })
  expect(overflow.items).toEqual([])

  const pastTheEnd = await listAdminProducts(db, {
    q: "ban dep dac",
    category: "",
    status: "all",
    page: 99,
  })
  expect(pastTheEnd.page).toBe(1)
  expect(pastTheEnd.items.map((i) => i.id)).toEqual([specialId])

  const detail = await readAdminProduct(db, specialId)
  expect(detail?.hasActiveSale).toBe(true)
  expect(detail?.photoMeta["a".repeat(32)]).toEqual({
    width: 100,
    height: 100,
    transparent: true,
  })
})

test("listAdminProducts rejects null bytes without crashing Postgres", async () => {
  expect(
    await listAdminProducts(db, {
      q: "\0",
      category: "",
      status: "all",
      page: 1,
    })
  ).toEqual({ total: 0, page: 1, pageSize: 24, items: [] })

  expect(
    await listAdminProducts(db, {
      q: "",
      category: "so\0fa",
      status: "all",
      page: 1,
    })
  ).toEqual({ total: 0, page: 1, pageSize: 24, items: [] })
})

test("saveProduct with publish on an already-published product records saved action", async () => {
  const { id, product } = await create(true)
  const next = await saveProduct(
    db,
    id,
    1,
    { ...product, name: "Đã đăng sửa lại" },
    null,
    { publish: true }
  )
  expect(next).toBe(2)
  const [entry] = await db
    .select({ action: revision.action })
    .from(revision)
    .where(
      sql`${revision.entity} = 'product' and ${revision.entityId} = ${id} and ${revision.version} = 2`
    )
  expect(entry?.action).toBe("saved")
})

test("updateProductPricesSchema rejects duplicate variant ids", () => {
  const parsed = updateProductPricesSchema.safeParse({
    mode: "variants",
    variants: [
      { id: 1, price: 1_000_000, stock: { state: "in-stock" } },
      { id: 1, price: 2_000_000, stock: { state: "in-stock" } },
    ],
  })
  expect(parsed.success).toBe(false)
})
