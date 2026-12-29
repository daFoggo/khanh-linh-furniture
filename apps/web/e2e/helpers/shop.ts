import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { createDb } from "@workspace/db/client"
import { storePhoto } from "@workspace/db/photos"
import { createProduct } from "@workspace/db/products"
import { category, room, setting } from "@workspace/db/schema"
import { settingsSchema } from "@workspace/db/settings"
import type { Settings } from "@workspace/db/settings"

import { appUrl, emptyAdminUrl, photoDir } from "./database"

const db = createDb(appUrl)
const photos = join(import.meta.dirname, "../../../../prototype/design/img")

export const seller: Settings["seller"] = {
  name: "Nội thất Thử Nghiệm",
  address: "",
  taxCode: "",
  phone: "0900000111",
  email: "hoi@shop.example",
  zalo: "0900000222",
}

const settings = settingsSchema.parse({
  policy: {
    depositPercent: 30,
    freeShippingFrom: 5_000_000,
    shippingFee: 300_000,
    cityDays: [2, 4],
    farDays: [5, 8],
    cutoffHour: 15,
    holidays: [],
    frameWarrantyMonths: 24,
    otherWarrantyMonths: 12,
    returnDays: 7,
    opensAt: "9:00",
    closesAt: "20:30",
  },
  seller,
  legal: { privacy: "Quyền riêng tư", complaints: "Khiếu nại" },
})

const goods = [
  { slug: "sofa-vang", name: "Sofa Vàng", kind: "sofa", file: "c-sofa-vang" },
  { slug: "ghe-canh", name: "Ghế Cánh", kind: "ghe", file: "c-ghe-canh" },
  { slug: "ghe-den", name: "Ghế Đen", kind: "ghe", file: "c-ghe-den" },
  { slug: "ban-tron", name: "Bàn Tròn", kind: "ban", file: "c-ban-tra-tron" },
  { slug: "giuong-go", name: "Giường Gỗ", kind: "giuong", file: "c-giuong-go" },
  { slug: "den-xanh", name: "Đèn Xanh", kind: "den", file: "c-den-xanh" },
  { slug: "tab-go", name: "Tab Gỗ", kind: "khac", file: "c-tab" },
  { slug: "tu-nhap", name: "Tủ Nháp", kind: "tu", file: "c-tu-dai" },
]
const bestSeller = "ghe-den"
const draft = "tu-nhap"

async function store(file: string) {
  const bytes = await readFile(join(photos, `${file}.webp`))
  const stored = await storePhoto(db, photoDir, bytes)
  if ("error" in stored) throw new Error(`${file}: ${stored.error}`)
  return stored.id
}

export async function addShop() {
  const kinds = await db.select().from(category)
  for (const { slug, name, kind, file } of goods) {
    const categoryId = kinds.find((row) => row.slug === kind)?.id
    if (categoryId === undefined) throw new Error(`no kind ${kind}`)
    // oxlint-disable-next-line no-await-in-loop -- the order of the goods is the order in the shop
    const saved = await createProduct(
      db,
      {
        slug,
        name,
        categoryId,
        material: "Gỗ",
        description: "",
        specs: [],
        customSize: false,
        bestSeller: slug === bestSeller,
        wide: false,
        hanging: false,
        tileScale: 100,
        colours: [],
        sizes: [{ name: "Tiêu chuẩn", width: 80, depth: 80, height: 80 }],
        variants: [
          {
            colour: null,
            size: "Tiêu chuẩn",
            price: 2_000_000,
            stock: { state: "in-stock" },
          },
        ],
        photos: [
          {
            // oxlint-disable-next-line no-await-in-loop -- the order of the goods is the order in the shop
            photoId: await store(file),
            colour: null,
            role: "main",
            alt: name,
            focusX: 50,
            focusY: 50,
            box: { x: 0, y: 0, width: 1000, height: 1000 },
          },
        ],
      },
      { userId: null, publish: slug !== draft }
    )
    if (typeof saved === "string") throw new Error(`${slug}: ${saved}`)
  }
  await db.insert(room).values({
    slug: "phong-khach",
    name: "Phòng khách",
    alt: "Phòng khách xanh",
    photoId: await store("s-phong-khach-xanh"),
    focusX: 50,
    focusY: 50,
    position: 0,
  })
  await db.insert(setting).values(rowsOf(settings))
}

const rowsOf = (values: Record<string, unknown>) =>
  Object.entries(values).map(([key, value]) => ({ key, value }))

export async function breakSettingOfClosedShop(
  key: keyof Settings,
  changes: Record<string, unknown>
) {
  const empty = createDb(emptyAdminUrl)
  const broken = { ...settings, [key]: { ...settings[key], ...changes } }
  await empty.insert(setting).values(rowsOf(broken))
  return async () => {
    await empty.delete(setting)
    await empty.$client.end()
  }
}

export async function changeSeller(changes: Partial<Settings["seller"]>) {
  const value = { ...seller, ...changes }
  await db
    .insert(setting)
    .values({ key: "seller", value })
    .onConflictDoUpdate({ target: setting.key, set: { value } })
}

export const closeShop = () => db.$client.end()
