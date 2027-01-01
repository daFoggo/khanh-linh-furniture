import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { createEnv } from "@t3-oss/env-core"
import { sql } from "drizzle-orm"
import { z } from "zod/mini"

import { createDb, type Db, type Tx } from "../src/client.server.ts"
import {
  faqSchema,
  promotionSchema,
  roomSchema,
  showroomSchema,
} from "../src/content.ts"
import { createFaq } from "../src/faqs.server.ts"
import { createWithHistory } from "../src/history.server.ts"
import type { PhotoStore } from "../src/photo-store.server.ts"
import { storePhoto } from "../src/photos.server.ts"
import { createProduct } from "../src/products.server.ts"
import {
  category,
  product,
  promotion,
  promotionProduct,
  room,
  roomProduct,
  setting,
  showroom,
} from "../src/schema.server.ts"
import { settingSchemas } from "../src/settings.ts"
import { prototypeFolder, readPrototype } from "./prototype.ts"

type Prototype = Awaited<ReturnType<typeof readPrototype>>
type Item = Prototype["P"][number]

const longSide = { p: 1600, c: 1600, v: 1000, g: 1200 }
const sizeName = "Tiêu chuẩn"

const toSlug = (name: string) =>
  name
    .toLowerCase()
    .replaceAll("đ", "d")
    .normalize("NFD")
    .replaceAll(/\p{Mark}/gu, "")
    .replaceAll(/[^a-z0-9]+/g, "-")

function toFocus(position = "50% 50%") {
  const [focusX = 50, focusY = 50] = position.split(" ").map(Number.parseFloat)
  return { focusX, focusY }
}

function must<T>(value: T | undefined, what: string) {
  if (value === undefined) throw new Error(`the prototype has no ${what}`)
  return value
}

const wholePhoto = { x: 0, y: 0, width: 1000, height: 1000 }

const photosOf = (item: Item, { ANH }: Prototype, colour: string) => {
  const { anh = [], mau = [] } = ANH[item.k] ?? {}
  const [x, y, width, height] = item.b ?? []
  const cutOut = item.a ? `c-${item.k}.webp` : `mon/${item.k}.webp`
  const main = {
    file: item.scene ? `t-${item.k}-640.webp` : cutOut,
    colour,
    role: "main" as const,
    alt: `${item.n}, ${item.m}`,
    focusX: 50,
    focusY: 50,
    box:
      x === undefined ||
      y === undefined ||
      width === undefined ||
      height === undefined
        ? null
        : { x, y, width, height },
  }
  const others = mau.map(({ f, n }) => ({
    file: `mon/${f}-1200.webp`,
    colour: n,
    role: "main" as const,
    alt: `${item.n}, màu ${n.toLowerCase()}`,
    focusX: 50,
    focusY: 50,
    box: wholePhoto,
  }))
  const extras = anh
    .filter(({ f }) => f !== "ghe-khung-go-p0")
    .map(({ f, t, n }) => ({
      file: `${t === "g" ? "mon" : "sp"}/${f}-${longSide[t]}.webp`,
      colour: null,
      role: "extra" as const,
      alt: `${item.n}, ${n.toLowerCase()}`,
      focusX: 50,
      focusY: 50,
      box: t === "g" ? wholePhoto : null,
    }))
  const scene = item.scene
    ? [
        {
          file: `${item.scene}.webp`,
          colour: null,
          role: "extra" as const,
          alt: `${item.n}, trong phòng`,
          ...toFocus(item.at),
          box: null,
        },
      ]
    : []
  return [main, ...others, ...extras, ...scene]
}

function toProduct(item: Item, prototype: Prototype, categoryId: number) {
  const first = item.t ?? prototype.HUE[item.h][1]
  const [width, depth, height] = item.sz
  const colours = [
    { name: first, hex: item.d, hue: item.h },
    ...(prototype.ANH[item.k]?.mau ?? []).map(({ n, d, g }) => ({
      name: n,
      hex: d,
      hue: g || null,
    })),
  ]
  return {
    slug: toSlug(item.n),
    name: item.n,
    categoryId,
    material: item.m,
    description: "",
    specs: [],
    customSize: false,
    bestSeller: prototype.BEST.includes(item.k),
    wide: item.w === 1,
    hanging: item.hang === 1,
    tileScale: item.s ?? 100,
    colours,
    sizes: [{ name: sizeName, width, depth, height }],
    variants: colours.map(({ name }) => ({
      colour: name,
      size: sizeName,
      price: item.o ?? item.p,
      stock: { state: "in-stock" as const },
    })),
    photos: photosOf(item, prototype, first),
  }
}

async function readCategories(tx: Tx) {
  const rows = await tx
    .select({ slug: category.slug, id: category.id })
    .from(category)
  return new Map(rows.map(({ slug, id }) => [slug, id]))
}

async function addPromotions(
  tx: Tx,
  { P }: Prototype,
  ids: Map<string, number>
) {
  const byPercent = Map.groupBy(
    P.filter(({ o }) => o !== undefined),
    (item) => Math.round((1 - item.p / (item.o ?? item.p)) * 100)
  )
  const today = sql`(now() at time zone 'Asia/Ho_Chi_Minh')::date`
  await Array.fromAsync(byPercent, ([percent, items]) =>
    createWithHistory(tx, "promotion", null, async (step) => {
      const productIds = items.map(({ k }) => must(ids.get(k), k))
      const [row] = await step
        .insert(promotion)
        .values({
          name: `Giảm ${percent}%`,
          percent,
          startsOn: today,
          endsOn: sql`${today} + 30`,
        })
        .returning()
      const { id, ...columns } = must(row, "promotion")
      await step
        .insert(promotionProduct)
        .values(productIds.map((productId) => ({ promotionId: id, productId })))
      return { id, data: promotionSchema.parse({ ...columns, productIds }) }
    })
  )
}

async function addRooms(
  tx: Tx,
  { ROOMS, MORE }: Prototype,
  ids: Map<string, number>,
  photoIds: Map<string, string>
) {
  await Array.fromAsync(
    ROOMS.entries(),
    ([position, [name, file, alt, at, inPhoto]]) =>
      createWithHistory(tx, "room", null, async (step) => {
        const keys = [...inPhoto, ...must(MORE[position], "room")]
        const { products, ...columns } = roomSchema.parse({
          slug: toSlug(name),
          name,
          alt,
          photoId: photoIds.get(`${file}.webp`),
          ...toFocus(at),
          products: keys.map((key, index) => ({
            productId: must(ids.get(key), key),
            inPhoto: index < inPhoto.length,
          })),
        })
        const [row] = await step
          .insert(room)
          .values({ ...columns, position })
          .returning({ id: room.id })
        const { id } = must(row, "room")
        await step.insert(roomProduct).values(
          products.map((item, index) => ({
            ...item,
            roomId: id,
            position: index,
          }))
        )
        return { id, data: { ...columns, products } }
      })
  )
}

const settingsOf = ({ RULE }: Prototype) => ({
  policy: settingSchemas.policy.parse({
    depositPercent: RULE.coc * 100,
    freeShippingFrom: RULE.free,
    shippingFee: RULE.phi,
    cityDays: RULE.ngay,
    farDays: RULE.xa,
    cutoffHour: RULE.chot,
    holidays: RULE.nghi,
    frameWarrantyMonths: RULE.bh[0],
    otherWarrantyMonths: RULE.bh[1],
    returnDays: RULE.tra,
    opensAt: RULE.mo[0],
    closesAt: RULE.mo[1],
  }),
  seller: settingSchemas.seller.parse({
    name: "Khánh Linh",
    address: "",
    taxCode: "",
    phone: "0900000000",
    email: "chao@khanhlinh.example",
    zalo: "0900000000",
  }),
  legal: settingSchemas.legal.parse({
    privacy:
      "Bản mẫu, phải thay trước khi mở web.\n\nShop chỉ dùng số điện thoại và địa chỉ của bạn để tư vấn và giao hàng, không đưa cho bên khác.",
    complaints:
      "Bản mẫu, phải thay trước khi mở web.\n\nGọi hoặc nhắn Zalo cho shop. Shop trả lời trong ba ngày làm việc.",
  }),
})

async function storePhotos(
  db: Db,
  store: PhotoStore | string,
  files: Set<string>
) {
  const queue = files.values()
  const worker = () =>
    Array.fromAsync(queue, async (file) => {
      const bytes = await readFile(join(prototypeFolder, "img", file))
      const result = await storePhoto(db, store, bytes)
      if ("error" in result) throw new Error(`${file}: ${result.error}`)
      return [file, result.id] as const
    })
  const stored = await Promise.all([worker(), worker(), worker()])
  return new Map(stored.flat())
}

export async function importSample(db: Db, store: PhotoStore | string) {
  if ((await db.$count(product)) > 0)
    throw new Error("this database already has products")
  const prototype = await readPrototype()
  const files = new Set([
    ...prototype.P.flatMap((item) =>
      photosOf(item, prototype, "").map(({ file }) => file)
    ),
    ...prototype.ROOMS.map(([, file]) => `${file}.webp`),
  ])
  const photoIds = await storePhotos(db, store, files)

  await db.transaction(async (tx) => {
    const categories = await readCategories(tx)
    const created = await Array.fromAsync(prototype.P, async (item) => {
      const { photos, ...columns } = toProduct(
        item,
        prototype,
        must(categories.get(item.c), item.c)
      )
      const id = await createProduct(
        tx,
        {
          ...columns,
          photos: photos.map(
            ({ file, colour, role, alt, focusX, focusY, box }) => ({
              photoId: must(photoIds.get(file), file),
              colour,
              role,
              alt,
              focusX,
              focusY,
              box,
            })
          ),
        },
        { userId: null, publish: true, allowOpaqueMain: true }
      )
      if (typeof id === "string") throw new Error(`${item.k}: ${id}`)
      return [item.k, id] as const
    })
    const ids = new Map(created)
    await addPromotions(tx, prototype, ids)
    await addRooms(tx, prototype, ids, photoIds)
    await Array.fromAsync(prototype.faqs, ([question, answer]) =>
      createFaq(
        tx,
        faqSchema.parse({
          question,
          answer: answer
            .replace(" Lúc đặt có ô ghi chú cho đội giao.", "")
            .replace("số điện thoại đặt hàng", "số điện thoại lúc đặt"),
        }),
        null
      )
    )
    await Array.fromAsync(
      prototype.showrooms.entries(),
      ([position, [name, address]]) =>
        createWithHistory(tx, "showroom", null, async (step) => {
          const data = showroomSchema.parse({ name, address })
          const [row] = await step
            .insert(showroom)
            .values({ ...data, position })
            .returning({ id: showroom.id })
          return { id: must(row, "showroom").id, data }
        })
    )
    await Array.fromAsync(
      Object.entries(settingsOf(prototype)),
      ([key, value]) =>
        createWithHistory(tx, "setting", null, async (step) => {
          const [row] = await step
            .insert(setting)
            .values({ key, value })
            .returning({ id: setting.id })
          return { id: must(row, "setting").id, data: value }
        })
    )
  })
}

if (import.meta.main) {
  const env = createEnv({
    server: {
      DATABASE_ADMIN_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    },
    runtimeEnv: process.env,
  })
  const { readPhotoStore } = await import("../src/env.server.ts")
  const store = readPhotoStore()
  const db = createDb(env.DATABASE_ADMIN_URL)
  try {
    await importSample(db, store)
    process.stdout.write("sample data is in\n")
  } finally {
    await db.$client.end()
  }
}
