import { once } from "node:events"
import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import type { IncomingMessage, ServerResponse } from "node:http"
import { text } from "node:stream/consumers"

import { indexNowKey } from "@workspace/core/request/index-now"
import type { Db } from "@workspace/db/client"
import type { Room } from "@workspace/db/content"
import type { Post } from "@workspace/db/post"
import type { Product } from "@workspace/db/product"
import { photo } from "@workspace/db/schema"
import { createTestDb } from "@workspace/db/testing"
import type { User } from "@workspace/db/user"
import { createUser } from "@workspace/db/users"
import {
  afterAll,
  beforeAll,
  beforeEach,
  expect,
  test,
  vi,
} from "vite-plus/test"
import { z } from "zod/mini"

import * as posts from "@/features/posts/server"
import * as products from "@/features/products/server"
import * as rooms from "@/features/rooms/server"

const shared = vi.hoisted<{ db?: Db; origin: string; endpoint: string }>(
  () => ({ origin: "https://shop.test", endpoint: "" })
)
vi.mock("@workspace/db/instance", () => ({
  get db() {
    return shared.db
  },
}))
vi.mock("@workspace/core/env", () => ({
  env: {
    get APP_URL() {
      return shared.origin
    },
  },
}))
vi.mock("@workspace/core/request/index-now", async (load) => ({
  ...(await load<object>()),
  get indexNowEndpoint() {
    return shared.endpoint
  },
}))
vi.mock("@tanstack/react-start/server", () => ({
  setResponseHeader: () => undefined,
}))

const messageSchema = z.looseObject({ urlList: z.array(z.string()) })
const told: { type: unknown; body: z.infer<typeof messageSchema> }[] = []
let answer: number | "never" = 200
const listen = async (request: IncomingMessage, response: ServerResponse) => {
  told.push({
    type: request.headers["content-type"],
    body: messageSchema.parse(JSON.parse(await text(request))),
  })
  if (answer !== "never") response.writeHead(answer).end()
}
const standIn = createServer((request, response) => {
  void listen(request, response)
})
const logged = vi.spyOn(console, "error").mockImplementation(() => undefined)

const lan: User = { id: 0, name: "Lan", email: "lan@test.vn", role: "staff" }
const photoId = "a".repeat(32)
let categoryId = 0

beforeAll(async () => {
  standIn.listen(0, "127.0.0.1")
  await once(standIn, "listening")
  const address = standIn.address()
  if (!address || typeof address === "string") throw new Error("no port")
  shared.endpoint = `http://127.0.0.1:${address.port}/indexnow`
  const { db, admin } = await createTestDb()
  shared.db = db
  const id = await createUser(db, {
    name: "Lan",
    email: "lan@test.vn",
    role: "staff",
    password: "mat khau dai",
  })
  if (id === "email-taken") throw new Error("Lan exists")
  lan.id = id
  await admin
    .insert(photo)
    .values({ id: photoId, width: 800, height: 600, transparent: true })
  const [category] = await products.readCategories()
  categoryId = category?.id ?? 0
})
afterAll(() => {
  standIn.closeAllConnections()
  standIn.close()
})
beforeEach(() => {
  told.length = 0
  logged.mockClear()
  answer = 200
  shared.origin = "https://shop.test"
})

const urls = () => told.map(({ body }) => body.urlList)
async function tells(path: string[], run: () => Promise<unknown>) {
  told.length = 0
  await run()
  await vi.waitFor(() => {
    expect(urls()).toEqual([path.map((one) => `https://shop.test${one}`)])
  })
}

const cover = { photoId, alt: "Ảnh", focusX: 50, focusY: 50 }
const post = (slug: string): Post => ({
  slug,
  title: "Chọn sofa",
  summary: "Tóm tắt",
  cover,
  content: {
    type: "doc",
    content: [{ type: "paragraph", content: [{ type: "text", text: "a" }] }],
  },
})
const product = (slug: string): Product => ({
  slug,
  name: "Sofa Thử",
  categoryId,
  material: "Vải bố",
  description: "",
  specs: [],
  customSize: false,
  bestSeller: false,
  wide: false,
  hanging: false,
  tileScale: 90,
  colours: [],
  sizes: [{ name: "Tiêu chuẩn", width: 160, depth: 80, height: 75 }],
  variants: [
    {
      colour: null,
      size: "Tiêu chuẩn",
      price: 5_000_000,
      stock: { state: "in-stock" },
    },
  ],
  photos: [{ ...cover, colour: null, role: "main", box: null }],
})
const room = (slug: string): Room => ({
  slug,
  name: "Phòng thử",
  photoId,
  alt: "Ảnh",
  focusX: 50,
  focusY: 50,
  products: [],
})

let sentinels = 0
async function toldBesidesSentinel() {
  sentinels += 1
  const slug = `linh-canh-${sentinels}`
  shared.origin = "https://shop.test"
  await posts.addPost(lan, { post: post(slug), publish: true })
  const sentinel = [`https://shop.test/bai-viet/${slug}`]
  await vi.waitFor(() => {
    expect(urls()).toContainEqual(sentinel)
  })
  return urls().filter((list) => list[0] !== sentinel[0])
}

async function timeToPublish(slug: string) {
  const start = performance.now()
  const added = await posts.addPost(lan, { post: post(slug), publish: true })
  expect(added.id).toBeGreaterThan(0)
  return performance.now() - start
}

test("the key is served by the shop under its own name", async () => {
  const file = new URL(
    `../../../../../web/public/${indexNowKey}.txt`,
    import.meta.url
  )
  expect(indexNowKey).toMatch(/^[a-f0-9]{32}$/)
  expect(await readFile(file, "utf8")).toBe(indexNowKey)
})

test("an article is told once visitors have it, never as a draft", async () => {
  const { id } = await posts.addPost(lan, {
    post: post("bai-mot"),
    publish: false,
  })
  const change = { id, post: post("bai-hai"), publish: false }
  await posts.changePost(lan, { ...change, version: 1 })
  await posts.hidePost(lan, { id, version: 2, isHidden: true })
  await posts.hidePost(lan, { id, version: 3, isHidden: false })
  await posts.bringPostBack(lan, { id, version: 4, from: 1 })
  expect(await toldBesidesSentinel()).toEqual([])

  const path = ["/bai-viet/bai-hai"]
  await tells(path, () => posts.publishDraftPost(lan, { id, version: 5 }))
  expect(told[0]).toEqual({
    type: "application/json; charset=utf-8",
    body: {
      host: "shop.test",
      key: indexNowKey,
      keyLocation: `https://shop.test/${indexNowKey}.txt`,
      urlList: ["https://shop.test/bai-viet/bai-hai"],
    },
  })
  await tells(path, () => posts.changePost(lan, { ...change, version: 6 }))
  await tells(path, () => posts.bringPostBack(lan, { id, version: 7, from: 1 }))
  await tells(path, () =>
    posts.hidePost(lan, { id, version: 8, isHidden: true })
  )
  told.length = 0
  await posts.changePost(lan, { ...change, version: 9 })
  expect(await toldBesidesSentinel()).toEqual([])
  await tells(path, () =>
    posts.hidePost(lan, { id, version: 10, isHidden: false })
  )
  await tells(["/bai-viet/bai-ba"], () =>
    posts.addPost(lan, { post: post("bai-ba"), publish: true })
  )
})

test("a product is told when it is published, changed, priced, hidden, shown and brought back", async () => {
  const { id } = await products.addProduct(lan, {
    product: product("sofa-thu"),
    publish: false,
  })
  await products.changeProductPrices(lan, {
    id,
    version: 1,
    update: { mode: "all", price: 6_000_000 },
  })
  expect(await toldBesidesSentinel()).toEqual([])
  const path = ["/san-pham/sofa-thu"]
  await tells(path, () => products.publishDraftProduct(lan, { id, version: 2 }))
  await tells(path, () =>
    products.changeProduct(lan, {
      id,
      version: 3,
      product: product("sofa-thu"),
    })
  )
  await tells(path, () =>
    products.changeProductPrices(lan, {
      id,
      version: 4,
      update: { mode: "all", price: 7_000_000 },
    })
  )
  await tells(path, () =>
    products.hideProduct(lan, { id, version: 5, isHidden: true })
  )
  await tells(path, () =>
    products.hideProduct(lan, { id, version: 6, isHidden: false })
  )
  await tells(path, () =>
    products.bringProductBack(lan, { id, version: 7, from: 1 })
  )
  await tells(["/san-pham/sofa-hai"], () =>
    products.addProduct(lan, { product: product("sofa-hai"), publish: true })
  )
})

test("a room is told at once, and with its old address when that changed", async () => {
  await tells(["/theo-phong/phong-thu"], () =>
    rooms.addRoom(lan, room("phong-thu"))
  )
  const added = (await rooms.readRooms()).find(
    ({ slug }) => slug === "phong-thu"
  )
  const id = added?.id ?? 0
  await tells(["/theo-phong/phong-moi", "/theo-phong/phong-thu"], () =>
    rooms.changeRoom(lan, { ...room("phong-moi"), id, version: 1 })
  )
  await tells(["/theo-phong/phong-moi"], () =>
    rooms.hideRoom(lan, { id, version: 2, isHidden: true })
  )
  told.length = 0
  await rooms.bringRoomBack(lan, { id, version: 3, from: 2 })
  expect(await toldBesidesSentinel()).toEqual([])
  await tells(["/theo-phong/phong-moi"], () =>
    rooms.hideRoom(lan, { id, version: 4, isHidden: false })
  )
  await tells(["/theo-phong/phong-moi"], () =>
    rooms.bringRoomBack(lan, { id, version: 5, from: 2 })
  )
})

test("what is refused or changes nothing is not told", async () => {
  const { id } = await posts.addPost(lan, {
    post: post("bai-bon"),
    publish: true,
  })
  await vi.waitFor(() => {
    expect(told).toHaveLength(1)
  })
  told.length = 0
  await expect(
    posts.changePost(lan, {
      id,
      version: 9,
      post: post("bai-bon"),
      publish: false,
    })
  ).rejects.toMatchObject({ code: "stale" })
  await posts.publishDraftPost(lan, { id, version: 1 })
  await posts.hidePost(lan, { id, version: 1, isHidden: false })
  expect(await toldBesidesSentinel()).toEqual([])
})

test("a shop without https tells nobody", async () => {
  shared.origin = "http://localhost:3000"
  await posts.addPost(lan, { post: post("bai-nam"), publish: true })
  expect(await toldBesidesSentinel()).toEqual([])
  expect(logged).not.toHaveBeenCalled()
})

test("a search engine that hangs, fails or is gone never slows or breaks a save", async () => {
  answer = "never"
  expect(await timeToPublish("treo")).toBeLessThan(2000)
  await vi.waitFor(
    () => {
      expect(logged).toHaveBeenCalledWith(
        expect.stringMatching(/"kind":"index-now".*TimeoutError/)
      )
    },
    { timeout: 8000 }
  )
  answer = 500
  logged.mockClear()
  expect(await timeToPublish("loi")).toBeLessThan(2000)
  await vi.waitFor(() => {
    expect(logged).toHaveBeenCalledWith(
      expect.stringContaining("IndexNow answered 500")
    )
  })
  const { endpoint } = shared
  shared.endpoint = "http://127.0.0.1:1/indexnow"
  logged.mockClear()
  expect(await timeToPublish("mat")).toBeLessThan(2000)
  await vi.waitFor(() => {
    expect(logged).toHaveBeenCalledWith(
      expect.stringContaining('"kind":"index-now"')
    )
  })
  shared.endpoint = endpoint
})
