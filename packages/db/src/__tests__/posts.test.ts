import { eq } from "drizzle-orm"
import { beforeAll, expect, test, vi } from "vite-plus/test"

import type { AdminStatus } from "../admin-list.ts"
import type { Db } from "../client.server.ts"
import { listRevisions, readRevision } from "../history.server.ts"
import type { Post, PostBlock } from "../post.ts"
import {
  createPost,
  listPostsAdmin,
  publishPost,
  readPostAdmin,
  restorePost,
  savePost,
  setPostHidden,
} from "../posts.server.ts"
import {
  createProduct,
  setProductHidden,
  updateProductPrices,
} from "../products.server.ts"
import { createPromotion } from "../promotions.server.ts"
import { photo, post, revision } from "../schema.server.ts"
import { listPosts, readPost } from "../shop.server.ts"
import { listSitemap } from "../sitemap.server.ts"
import { prepareSample, samplePost, sampleProduct } from "./sample.ts"
import { createTestDb } from "./test-db.ts"

const now = new Date("2027-01-11T12:00:00+07:00")
const draft = { userId: null, publish: false }
const live = { userId: null, publish: true }
const everything = { q: "", status: "all", page: 1 } as const
let db: Db
let admin: Db
let categoryId: number
let count = 0

beforeAll(async () => {
  ;({ db, admin } = await createTestDb())
  categoryId = await prepareSample(admin)
  await admin.insert(photo).values({
    id: "b".repeat(32),
    width: 1600,
    height: 900,
    transparent: false,
  })
})

async function add(change: Partial<Post> = {}, options = draft) {
  count += 1
  const values: Post = { ...samplePost, slug: `bai-${count}`, ...change }
  const id = await createPost(db, values, options)
  if (typeof id === "string") throw new Error(id)
  return { id, values }
}

async function addProduct() {
  count += 1
  const id = await createProduct(
    db,
    { ...sampleProduct(categoryId), slug: `mon-${count}` },
    live
  )
  if (typeof id === "string") throw new Error(id)
  return id
}

async function read(id: number) {
  const found = await readPostAdmin(db, id)
  if (!found) throw new Error(`no post ${id}`)
  return found
}

const find = async (q: string) =>
  (await listPostsAdmin(db, { ...everything, q })).items.map(({ id }) => id)

const withBlocks = (...content: PostBlock[]): Pick<Post, "content"> => ({
  content: { type: "doc", content },
})
const card = (productId: number): PostBlock => ({
  type: "productCard",
  attrs: { productId },
})
const picture = (photoId: string): PostBlock => ({
  type: "photo",
  attrs: { photoId, alt: "Ảnh trong bài" },
})
const words = (text: string): PostBlock => ({
  type: "paragraph",
  content: [{ type: "text", text }],
})

test("a post reads back as it was written, with the size of its photos", async () => {
  const { id, values } = await add(withBlocks(picture("b".repeat(32))))
  expect(await read(id)).toEqual({
    id,
    version: 1,
    publishedAt: null,
    hiddenAt: null,
    updatedAt: expect.any(Date),
    post: values,
    photoMeta: {
      ["a".repeat(32)]: { width: 100, height: 100, transparent: true },
      ["b".repeat(32)]: { width: 1600, height: 900, transparent: false },
    },
  })
  expect(await readRevision(db, "post", id, 1)).toEqual(values)
  expect(await readPostAdmin(db, 999_999)).toBeUndefined()

  const empty = await add({ cover: null, summary: "", ...withBlocks() })
  expect((await read(empty.id)).post).toEqual(empty.values)
  const { items } = await listPostsAdmin(db, everything)
  expect(items.slice(0, 2)).toMatchObject([
    { id: empty.id, title: empty.values.title, cover: null, version: 1 },
    { id, publishedAt: null, hiddenAt: null, cover: { width: 100 } },
  ])
  expect(items[0]).not.toHaveProperty("content")
})

test("the list finds a title without accents, and takes signs as they are", async () => {
  const door = (await add({ title: "Đo cửa trước khi mua Tủ 55" })).id
  const sale = (await add({ title: "Giảm 20%_thật \\ nhanh" })).id
  const apart = (await add({ title: "Đệm êm".normalize("NFD") })).id
  const searches: [string, number][] = [
    ["do cua", door],
    ["ĐO CỬA", door],
    [" đo cửa ", door],
    ["tu 55", door],
    ["55", door],
    ["20%_", sale],
    ["%_", sale],
    ["\\", sale],
    ["dem em", apart],
    ["Đệm êm", apart],
  ]
  expect(
    await Promise.all(searches.map(async ([q]) => [q, await find(q)]))
  ).toEqual(searches.map(([q, id]) => [q, [id]]))
  expect(await find("chon-sofa-khong-co")).toEqual([])
  expect(await find("\0")).toEqual([])
})

test("the list keeps to one state, newest first, and a page past the end is the last", async () => {
  const title = "Dãy bài"
  const ids: number[] = []
  for (let at = 0; at < 26; at += 1) {
    // oxlint-disable-next-line no-await-in-loop -- the order of the ids is what the test reads
    ids.unshift((await add({ title }, at < 25 ? live : draft)).id)
  }
  const [newest = 0, hidden = 0, ...shown] = ids
  await setPostHidden(db, { id: hidden, version: 1, isHidden: true }, null)
  const list = async (status: AdminStatus, page = 1) => {
    const { items, ...rest } = await listPostsAdmin(db, {
      q: "day bai",
      status,
      page,
    })
    return { ...rest, ids: items.map(({ id }) => id) }
  }
  const pageSize = 24
  expect(await list("all")).toEqual({
    total: 26,
    page: 1,
    pageSize,
    ids: ids.slice(0, 24),
  })
  const last = { total: 26, page: 2, pageSize, ids: ids.slice(24) }
  expect(await list("all", 2)).toEqual(last)
  expect(await list("all", 100_000)).toEqual(last)
  const only = (found: number[]) => ({
    total: found.length,
    page: 1,
    pageSize,
    ids: found,
  })
  expect(await list("draft")).toEqual(only([newest]))
  expect(await list("hidden", 9)).toEqual(only([hidden]))
  expect(await list("published")).toEqual(only(shown))
})

test("each step leaves one revision, and only some change the date of the post", async () => {
  const { id, values } = await add()
  const before = new Date("2020-01-01T00:00:00Z")
  const step = async (
    run: () => Promise<number | string>,
    changes: boolean
  ) => {
    await admin.update(post).set({ updatedAt: before }).where(eq(post.id, id))
    const next = await run()
    const saved = await read(id)
    expect(saved.version).toBe(next)
    expect(saved.updatedAt > before).toBe(changes)
    expect(await readRevision(db, "post", id, saved.version)).toEqual(
      saved.post
    )
  }
  const next = { ...values, title: "Mới" }
  await step(() => savePost(db, { id, version: 1 }, next, draft), true)
  await step(() => publishPost(db, { id, version: 2 }, null), true)
  await step(
    () => setPostHidden(db, { id, version: 3, isHidden: true }, null),
    false
  )
  await step(
    () => setPostHidden(db, { id, version: 4, isHidden: false }, null),
    false
  )
  await step(() => restorePost(db, { id, version: 5, from: 1 }, null), true)
  expect((await read(id)).post.title).toBe(values.title)
  await step(() => restorePost(db, { id, version: 6, from: 2 }, null), true)
  expect((await read(id)).post.title).toBe("Mới")
  await step(() => restorePost(db, { id, version: 7, from: 6 }, null), true)
  expect((await read(id)).post).toEqual(values)
  expect((await listRevisions(db, "post", id)).map((r) => r.action)).toEqual([
    "restored",
    "restored",
    "restored",
    "shown",
    "hidden",
    "published",
    "saved",
    "created",
  ])
})

test("a save can publish at once, and what does not change is refused", async () => {
  const { id, values } = await add()
  expect(await savePost(db, { id, version: 1 }, values, live)).toBe(2)
  const first = (await read(id)).publishedAt
  expect(first).toBeInstanceOf(Date)
  expect(await savePost(db, { id, version: 2 }, values, live)).toBe(3)
  expect((await read(id)).publishedAt).toEqual(first)
  expect((await listRevisions(db, "post", id)).map((r) => r.action)).toEqual([
    "saved",
    "published",
    "created",
  ])
  expect(await publishPost(db, { id, version: 3 }, null)).toBe("unchanged")
  const hide = (version: number, isHidden: boolean) =>
    setPostHidden(db, { id, version, isHidden }, null)
  expect(await hide(3, false)).toBe("unchanged")
  expect(await hide(3, true)).toBe(4)
  expect(await hide(4, true)).toBe("unchanged")
  expect((await read(id)).version).toBe(4)
})

test("an old version is refused everywhere and changes nothing", async () => {
  const { id, values } = await add()
  await savePost(db, { id, version: 1 }, values, draft)
  const before = await read(id)
  const old = { id, version: 1 }
  expect(
    await Promise.all([
      savePost(db, old, { ...values, title: "Cũ" }, draft),
      publishPost(db, old, null),
      setPostHidden(db, { ...old, isHidden: true }, null),
      restorePost(db, { ...old, from: 1 }, null),
      savePost(db, { id: 999_999, version: 1 }, values, draft),
    ])
  ).toEqual(["stale", "stale", "stale", "stale", "stale"])
  expect(await read(id)).toEqual(before)
})

test("one of two connections that save or publish at the same time wins", async () => {
  const { id, values } = await add()
  const round = async (version: number): Promise<void> => {
    const results = await Promise.all([
      savePost(db, { id, version }, { ...values, title: "a" }, draft),
      savePost(admin, { id, version }, { ...values, title: "b" }, draft),
    ])
    expect(new Set(results)).toEqual(new Set([version + 1, "stale"]))
    expect((await read(id)).post.title).toBe(results[0] === "stale" ? "b" : "a")
    if (version < 10) await round(version + 1)
  }
  await round(1)
  const results = await Promise.all([
    publishPost(db, { id, version: 11 }, null),
    publishPost(admin, { id, version: 11 }, null),
  ])
  expect(new Set(results)).toEqual(new Set([12, "stale"]))
  expect(await listRevisions(db, "post", id)).toHaveLength(12)
})

test("the address changes as a draft, is fixed once published, and no restore moves it", async () => {
  const { id, values } = await add()
  const moved = { ...values, slug: "da-doi" }
  expect(await savePost(db, { id, version: 1 }, moved, draft)).toBe(2)
  expect(await restorePost(db, { id, version: 2, from: 1 }, null)).toBe(3)
  expect((await read(id)).post.slug).toBe("da-doi")
  await publishPost(db, { id, version: 3 }, null)
  await setPostHidden(db, { id, version: 4, isHidden: true }, null)
  expect(await savePost(db, { id, version: 5 }, values, draft)).toBe(6)
  expect(await restorePost(db, { id, version: 6, from: 1 }, null)).toBe(7)
  expect((await read(id)).post.slug).toBe("da-doi")
  expect(await readRevision(db, "post", id, 7)).toMatchObject({
    slug: "da-doi",
  })

  const other = await add()
  const taken = { ...other.values, slug: "da-doi" }
  expect(await savePost(db, { id: other.id, version: 1 }, taken, draft)).toBe(
    "slug-taken"
  )
  expect(await createPost(db, taken, draft)).toBe("slug-taken")
  expect((await read(other.id)).post).toEqual(other.values)
})

test("publishing needs a cover, a summary and content, and a published post keeps them", async () => {
  const cases = [
    ["no-cover", { cover: null }],
    ["no-summary", { summary: "" }],
    ["no-content", withBlocks({ type: "paragraph" })],
  ] as const
  await Promise.all(
    cases.map(async ([refusal, change]) => {
      const bare = await add(change)
      const target = { id: bare.id, version: 1 }
      expect(await publishPost(db, target, null)).toBe(refusal)
      expect(await savePost(db, target, bare.values, live)).toBe(refusal)
      expect(
        await createPost(db, { ...bare.values, slug: `x-${refusal}` }, live)
      ).toBe(refusal)
      expect((await read(bare.id)).publishedAt).toBeNull()

      expect(await savePost(db, target, samplePost, draft)).not.toBe(refusal)
    })
  )
  const { id, values } = await add({ cover: null })
  const good = { ...values, cover: samplePost.cover }
  expect(await savePost(db, { id, version: 1 }, good, live)).toBe(2)
  expect(await savePost(db, { id, version: 2 }, values, draft)).toBe("no-cover")
  expect(await restorePost(db, { id, version: 2, from: 1 }, null)).toBe(
    "no-cover"
  )
  expect((await read(id)).post).toEqual(good)
  await expect(
    db
      .update(post)
      .set({ coverPhotoId: null, coverAlt: null })
      .where(eq(post.id, id))
  ).rejects.toMatchObject({ cause: { constraint: "post_published_has_cover" } })
})

test("a photo or a product that does not exist is refused, a hidden product is not", async () => {
  const { id, values } = await add()
  const productId = await addProduct()
  await setProductHidden(
    db,
    { id: productId, version: 1, isHidden: true },
    null
  )
  const save = (change: Partial<Post>) =>
    savePost(db, { id, version: 1 }, { ...values, ...change }, draft)
  const gone = "f".repeat(32)
  const noPhoto = withBlocks(words("a"), picture(gone))
  const noProduct = withBlocks(card(productId), card(999_999))
  expect(await save(noPhoto)).toBe("missing-photo")
  expect(
    await save({ cover: { photoId: gone, alt: "a", focusX: 1, focusY: 1 } })
  ).toBe("missing-photo")
  expect(await save(noProduct)).toBe("missing-product")
  expect(
    await createPost(db, { ...values, ...noProduct, slug: "thieu" }, draft)
  ).toBe("missing-product")
  expect((await read(id)).version).toBe(1)
  expect(
    await save(
      withBlocks(card(productId), card(productId), picture("b".repeat(32)))
    )
  ).toBe(2)

  const setRevision = (data: object) =>
    admin.update(revision).set({ data }).where(eq(revision.entityId, id))
  const restore = () => restorePost(db, { id, version: 2, from: 1 }, null)
  await setRevision({ ...values, ...noPhoto })
  expect(await restore()).toBe("missing-photo")
  await setRevision({
    ...values,
    content: { type: "doc", content: [{ type: "html" }] },
  })
  expect(await restore()).toBe("unreadable")
  expect(await restorePost(db, { id, version: 2, from: 9 }, null)).toBe(
    "unreadable"
  )
})

test("a visitor reads photos with their size and cards with the price of now", async () => {
  const [sold, hidden] = [await addProduct(), await addProduct()]
  const { values } = await add(
    withBlocks(
      words("Đầu"),
      card(sold),
      picture("b".repeat(32)),
      card(hidden),
      card(sold),
      words("Cuối")
    ),
    live
  )
  const cards = async (at = now) =>
    (await readPost(db, values.slug, at))?.content.flatMap((block) =>
      block.type === "productCard" ? [block.product] : []
    )
  expect(await cards()).toHaveLength(3)
  await setProductHidden(db, { id: hidden, version: 1, isHidden: true }, null)
  await updateProductPrices(
    db,
    { id: sold, version: 1, update: { mode: "all", price: 8_000_000 } },
    null
  )
  await createPromotion(
    db,
    {
      name: "Giảm",
      percent: 10,
      startsOn: "2027-01-10",
      endsOn: "2027-01-12",
      productIds: [sold],
    },
    null
  )
  const shown = await readPost(db, values.slug, now)
  expect(shown).toEqual({
    slug: values.slug,
    title: values.title,
    summary: values.summary,
    publishedAt: expect.any(Date),
    updatedAt: null,
    authorName: null,
    authorNote: null,
    sharePath: expect.stringContaining(`/anh/chia-se/bai-viet/${values.slug}-`),
    cover: {
      id: "a".repeat(32),
      width: 100,
      height: 100,
      alt: samplePost.cover?.alt,
      focusX: samplePost.cover?.focusX,
      focusY: samplePost.cover?.focusY,
    },
    content: [
      words("Đầu"),
      {
        type: "productCard",
        product: expect.objectContaining({
          id: sold,
          price: 7_200_000,
          oldPrice: 8_000_000,
          percent: 10,
        }),
      },
      {
        type: "photo",
        photo: {
          id: "b".repeat(32),
          width: 1600,
          height: 900,
          alt: "Ảnh trong bài",
        },
      },
      { type: "productCard", product: expect.objectContaining({ id: sold }) },
      words("Cuối"),
    ],
  })
  const later = await cards(new Date("2027-01-13T12:00:00+07:00"))
  expect(later?.map(({ price }) => price)).toEqual([8_000_000, 8_000_000])
})

test("the writer is kept, shown and taken away again by an older version", async () => {
  const written = { authorName: "Lan", authorNote: "Thợ mộc của shop" }
  const { id, values } = await add({}, live)
  const before = await read(id)
  expect(before.post.authorName).toBeUndefined()
  await savePost(db, { id, version: 1 }, { ...values, ...written }, draft)
  expect(await readPost(db, values.slug, now)).toMatchObject(written)
  expect((await read(id)).post).toEqual({ ...values, ...written })
  expect(await readRevision(db, "post", id, 2)).toMatchObject(written)

  await restorePost(db, { id, version: 2, from: 1 }, null)
  expect((await read(id)).post).toEqual(before.post)
  const nobody = { authorName: null, authorNote: null }
  expect(await readPost(db, values.slug, now)).toMatchObject(nobody)
  await restorePost(db, { id, version: 3, from: 2 }, null)
  expect((await read(id)).post).toMatchObject(written)
  const empty = { ...values, authorName: "", authorNote: "" }
  await savePost(db, { id, version: 4 }, empty, draft)
  expect(await readPost(db, values.slug, now)).toMatchObject(nobody)
})

test("the date of an update is the last save on a later day in Viet Nam, and hiding is not one", async () => {
  const { id, values } = await add()
  const at = (version: number, time: string) =>
    admin.$client.query(
      "update revision set created_at = $1 where entity = 'post' and entity_id = $2 and version = $3",
      [time, id, version]
    )
  const updatedAt = async () =>
    (await readPost(db, values.slug, now))?.updatedAt
  await savePost(db, { id, version: 1 }, values, live)
  await admin
    .update(post)
    .set({ publishedAt: new Date("2027-01-05T15:00:00Z") })
    .where(eq(post.id, id))
  await at(1, "2027-01-04T00:00:00Z")
  await at(2, "2027-01-05T15:00:00Z")
  expect(await updatedAt()).toBeNull()

  await savePost(db, { id, version: 2 }, values, draft)
  await at(3, "2027-01-05T16:59:59Z")
  expect(await updatedAt()).toBeNull()
  await at(3, "2027-01-05T17:00:00Z")
  expect(await updatedAt()).toEqual(new Date("2027-01-05T17:00:00Z"))

  for (const isHidden of [true, false]) {
    const version = isHidden ? 3 : 4
    // oxlint-disable-next-line no-await-in-loop -- hidden first, then shown
    await setPostHidden(db, { id, version, isHidden }, null)
    // oxlint-disable-next-line no-await-in-loop -- the same
    await at(version + 1, `2027-01-0${version + 4}T00:00:00Z`)
  }
  expect(await updatedAt()).toEqual(new Date("2027-01-05T17:00:00Z"))
  await restorePost(db, { id, version: 5, from: 1 }, null)
  await at(6, "2027-01-09T01:00:00Z")
  expect(await updatedAt()).toEqual(new Date("2027-01-09T01:00:00Z"))
})

test("stored content that is not allowed fails loudly and names the post", async () => {
  const { id, values } = await add({}, live)
  await admin.$client.query("update post set content = $1 where id = $2", [
    { type: "doc", content: [{ type: "html" }] },
    id,
  ])
  const log = vi.spyOn(console, "error").mockImplementation(() => undefined)
  await expect(readPost(db, values.slug, now)).rejects.toThrow("unreadable")
  expect(log.mock.calls[0]?.[0]).toBe(`[db] unreadable post ${id}`)
  log.mockRestore()
  expect((await listPosts(db, 1)).items.map(({ slug }) => slug)).toContain(
    values.slug
  )
  await admin.delete(post).where(eq(post.id, id))
})

test("the list has 12 posts a page, the newest first", async () => {
  await admin.delete(post)
  expect(await listPosts(db, 1)).toEqual({ items: [], total: 0 })
  for (let day = 1; day <= 14; day += 1) {
    // oxlint-disable-next-line no-await-in-loop -- one after the other gives known ids
    const { id } = await add({ slug: `ngay-${day}` }, live)
    const publishedAt = new Date(Date.UTC(2027, 0, Math.min(day, 13)))
    // oxlint-disable-next-line no-await-in-loop -- the same
    await admin.update(post).set({ publishedAt }).where(eq(post.id, id))
  }
  await add({ slug: "nhap" })
  const slugs = async (page: number) => {
    const { items, total } = await listPosts(db, page)
    expect(total).toBe(14)
    return items.map(({ slug }) => slug)
  }
  const first = Array.from({ length: 12 }, (_, index) => `ngay-${14 - index}`)
  expect(await slugs(1)).toEqual(first)
  expect(await slugs(2)).toEqual(["ngay-2", "ngay-1"])
  expect(await slugs(3)).toEqual([])
  expect(await slugs(2 ** 40)).toEqual([])
  for (const odd of [0, -1, Number.NaN])
    // oxlint-disable-next-line no-await-in-loop -- three small reads
    expect(await slugs(odd)).toEqual(first)
  const { items } = await listPosts(db, 1)
  expect(Object.keys(items[0] ?? {}).toSorted()).toEqual([
    "cover",
    "publishedAt",
    "slug",
    "summary",
    "title",
  ])
  expect(items[0]?.publishedAt).toBeInstanceOf(Date)
  expect((await listSitemap(db)).posts).toHaveLength(14)
})
