import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { createEnv } from "@t3-oss/env-core"
import { sql } from "drizzle-orm"
import { z } from "zod/mini"

import { createDb, type Db, type Tx } from "../src/client.server.ts"
import { storePhoto } from "../src/photos.server.ts"
import { createProduct } from "../src/products.server.ts"
import {
  category,
  faq,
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
    box: { x: 0, y: 0, width: 1000, height: 1000 },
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
      box: null,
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

async function addCategories(tx: Tx, { CATS }: Prototype) {
  const shown = CATS.filter(([key]) => key !== "best" && key !== "sale")
  const rows = await tx
    .insert(category)
    .values([
      ...shown.map(
        ([slug, name, , , , tint, shape, shapeActive], position) => ({
          slug,
          name,
          position,
          tint,
          shape,
          shapeActive,
        })
      ),
      { slug: "khac", name: "Khác", position: shown.length },
    ])
    .returning()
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
  const rows = await tx
    .insert(promotion)
    .values(
      [...byPercent.keys()].map((percent) => ({
        name: `Giảm ${percent}%`,
        percent,
        startsOn: today,
        endsOn: sql`${today} + 30`,
      }))
    )
    .returning()
  await tx.insert(promotionProduct).values(
    rows.flatMap(({ id, percent }) =>
      must(byPercent.get(percent), `${percent}%`).map(({ k }) => ({
        promotionId: id,
        productId: must(ids.get(k), k),
      }))
    )
  )
}

async function addRooms(
  tx: Tx,
  { ROOMS, MORE }: Prototype,
  ids: Map<string, number>,
  photoIds: Map<string, string>
) {
  const rows = await tx
    .insert(room)
    .values(
      ROOMS.map(([name, file, alt, at], position) => ({
        slug: toSlug(name),
        name,
        alt,
        photoId: must(photoIds.get(`${file}.webp`), file),
        ...toFocus(at),
        position,
      }))
    )
    .returning()
  await tx.insert(roomProduct).values(
    rows.flatMap(({ id, position: at }) => {
      const inPhoto = must(ROOMS[at], "room")[4]
      return [...inPhoto, ...must(MORE[at], "room")].map((key, position) => ({
        roomId: id,
        productId: must(ids.get(key), key),
        inPhoto: position < inPhoto.length,
        position,
      }))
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
})

async function storePhotos(db: Db, dataDir: string, files: Set<string>) {
  const queue = files.values()
  const worker = () =>
    Array.fromAsync(queue, async (file) => {
      const bytes = await readFile(join(prototypeFolder, "img", file))
      const result = await storePhoto(db, dataDir, bytes)
      if ("error" in result) throw new Error(`${file}: ${result.error}`)
      return [file, result.id] as const
    })
  const stored = await Promise.all([worker(), worker(), worker()])
  return new Map(stored.flat())
}

export async function importSample(db: Db, dataDir: string) {
  if ((await db.$count(product)) > 0)
    throw new Error("this database already has products")
  const prototype = await readPrototype()
  const files = new Set([
    ...prototype.P.flatMap((item) =>
      photosOf(item, prototype, "").map(({ file }) => file)
    ),
    ...prototype.ROOMS.map(([, file]) => `${file}.webp`),
  ])
  const photoIds = await storePhotos(db, dataDir, files)

  await db.transaction(async (tx) => {
    const categories = await addCategories(tx, prototype)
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
        { userId: null, publish: true }
      )
      if (typeof id === "string") throw new Error(`${item.k}: ${id}`)
      return [item.k, id] as const
    })
    const ids = new Map(created)
    await addPromotions(tx, prototype, ids)
    await addRooms(tx, prototype, ids, photoIds)
    await tx.insert(faq).values(
      prototype.faqs.map(([question, answer], position) => ({
        question,
        answer,
        position,
      }))
    )
    await tx.insert(showroom).values(
      prototype.showrooms.map(([name, address], position) => ({
        name,
        address,
        position,
      }))
    )
    await tx.insert(setting).values(
      Object.entries(settingsOf(prototype)).map(([key, value]) => ({
        key,
        value,
      }))
    )
  })
}

if (import.meta.main) {
  const env = createEnv({
    server: {
      DATABASE_ADMIN_URL: z.url({ protocol: /^postgres(ql)?$/ }),
      DATA_DIR: z.string(),
    },
    runtimeEnv: process.env,
  })
  const db = createDb(env.DATABASE_ADMIN_URL)
  try {
    await importSample(db, env.DATA_DIR)
    process.stdout.write("sample data is in\n")
  } finally {
    await db.$client.end()
  }
}
