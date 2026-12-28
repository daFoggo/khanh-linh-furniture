import { eq, sql } from "drizzle-orm"
import { beforeAll, expect, test, vi } from "vite-plus/test"
import { z } from "zod/mini"

import type { Db } from "../client.server.ts"
import type { Product } from "../product.ts"
import {
  createProduct,
  readProduct,
  restoreProduct,
  saveProduct,
} from "../products.server.ts"
import { revision, variant } from "../schema.server.ts"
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
  for (const photo of next.photos)
    photo.colour = photo.colour && swap(photo.colour)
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
  for (const photo of photos) photo.photoId = "b".repeat(32)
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
  for (const photo of next.photos) photo.colour &&= `${photo.colour} mới`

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
  for (const photo of controlColour.photos) {
    if (photo.colour) {
      photo.colour = photo.colour === "Nâu" ? "\u0001Nâu" : "\u0001Kem"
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
