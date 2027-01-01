import { readFile } from "node:fs/promises"
import { join } from "node:path"

import { createDb } from "@workspace/db/client"
import type { Db } from "@workspace/db/client"
import { storePhoto } from "@workspace/db/photos"
import type { Post } from "@workspace/db/post"
import { createPost } from "@workspace/db/posts"
import type { Product } from "@workspace/db/product"
import { createProduct } from "@workspace/db/products"
import { category, promotion, room, setting } from "@workspace/db/schema"
import { settingsSchema } from "@workspace/db/settings"
import type { Settings } from "@workspace/db/settings"

import { appUrl, emptyAdminUrl, photoDir } from "./database"
import { addProducts, hidden, onSale } from "./products"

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

export const settings = settingsSchema.parse({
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

const million = 1_000_000
const colours = {
  Đen: { name: "Đen", hex: "#1c1c1c", hue: "den" },
  Kem: { name: "Kem", hex: "#efe6d2", hue: "kem" },
  Xanh: { name: "Xanh", hex: "#3b5f8f", hue: "xanh" },
} as const
type Offer = [colour: keyof typeof colours, price: number, soldOut?: "soldOut"]

export const longName =
  "Sofa góc chữ L bọc vải chống bẩn khung gỗ sồi sấy khô nệm lông vũ tựa đầu gập được"
const coloured: { slug: string; name: string; offers: Offer[] }[] = [
  {
    slug: "sofa-hai-mau",
    name: "Sofa Hai Màu",
    offers: [
      ["Kem", 4 * million],
      ["Đen", 6 * million],
    ],
  },
  {
    slug: "sofa-het-den",
    name: "Sofa Hết Đen",
    offers: [
      ["Đen", 3 * million, "soldOut"],
      ["Kem", 9 * million],
    ],
  },
  {
    slug: "sofa-can",
    name: "Sofa Cạn",
    offers: [["Đen", 5 * million, "soldOut"]],
  },
  { slug: "sofa-bien", name: "Sofa Biển", offers: [["Xanh", 12 * million]] },
  { slug: "sofa-dai", name: longName, offers: [["Đen", 15 * million]] },
]
export const stools = Array.from({ length: 26 }, (_, index) => ({
  slug: `don-${index + 1}`,
  name: `Đôn ${index + 1}`,
}))
export const comesAndGoes = { slug: "ke-an-hien", name: "Kệ Ẩn Hiện" }
export const cheaper = { slug: "ke-giam-gia", name: "Kệ Giảm Giá" }
const bestSeller = "ghe-den"
export const draft = "tu-nhap"
export const article = "chon-sofa-phong-nho"
export const draftArticle = "bai-con-nhap"
export const hiddenArticle = "bai-da-an"

async function store(to: Db, file: string) {
  const bytes = await readFile(join(photos, `${file}.webp`))
  const stored = await storePhoto(to, photoDir, bytes)
  if ("error" in stored) throw new Error(`${file}: ${stored.error}`)
  return stored.id
}

export async function addShop(to: Db = db) {
  const kinds = await to.select().from(category)
  for (const { slug, name, kind, file } of goods) {
    const categoryId = kinds.find((row) => row.slug === kind)?.id
    if (categoryId === undefined) throw new Error(`no kind ${kind}`)
    // oxlint-disable-next-line no-await-in-loop -- the order of the goods is the order in the shop
    const saved = await createProduct(
      to,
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
            photoId: await store(to, file),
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
  await addProducts(to, (file) => store(to, file))
  await addMoreGoods(to, kinds)
  await addArticles(to)
  await to.insert(room).values({
    slug: "phong-khach",
    name: "Phòng khách",
    alt: "Phòng khách xanh",
    photoId: await store(to, "s-phong-khach-xanh"),
    focusX: 50,
    focusY: 50,
    position: 0,
  })
  await to.insert(setting).values(rowsOf(settings))
}

const text = (words: string) => ({ type: "text" as const, text: words })

async function addArticles(to: Db) {
  const { rows } = await to.$client.query<{ id: number; slug: string }>(
    "select id, slug from product"
  )
  const card = (slug: string) => {
    const productId = rows.find((row) => row.slug === slug)?.id
    if (productId === undefined) throw new Error(`no product ${slug}`)
    return { type: "productCard" as const, attrs: { productId } }
  }
  const paragraph = (words: string) => ({
    type: "paragraph" as const,
    content: [text(words)],
  })
  const item = (words: string) => ({
    type: "listItem" as const,
    content: [paragraph(words)],
  })
  const link = (words: string, href: string) => ({
    ...text(words),
    marks: [{ type: "link" as const, attrs: { href } }],
  })
  const photoId = await store(to, "s-phong-khach-xanh")
  const add = async (
    slug: string,
    title: string,
    content: Post["content"]["content"],
    publish = true
  ) => {
    const saved = await createPost(
      to,
      {
        slug,
        title,
        summary: `Tóm tắt: ${title}`,
        cover: { photoId, alt: "Phòng khách xanh", focusX: 20, focusY: 80 },
        content: { type: "doc", content },
      },
      { userId: null, publish }
    )
    if (typeof saved === "string") throw new Error(`${slug}: ${saved}`)
  }
  await add(article, "Chọn sofa cho phòng nhỏ", [
    {
      type: "paragraph",
      content: [
        { ...text("Chữ đậm"), marks: [{ type: "bold" }] },
        text(" và "),
        { ...text("chữ nghiêng"), marks: [{ type: "italic" }] },
        { type: "hardBreak" },
        link("Xem sofa", "/danh-muc/sofa?xep=gia-tang"),
        text(", "),
        link("trang khác", "https://example.com/do-phong"),
        text(", "),
        link("gọi shop", "tel:0900000111"),
      ],
    },
    { type: "heading", attrs: { level: 2 }, content: [text("Đo phòng")] },
    { type: "bulletList", content: [item("Lối đi 75 cm")] },
    { type: "heading", attrs: { level: 3 }, content: [text("Các bước")] },
    {
      type: "orderedList",
      attrs: { start: 3 },
      content: [item("Đo tường"), item("Trừ chỗ mở cửa")],
    },
    { type: "photo", attrs: { photoId, alt: "Sofa sát tường" } },
    card("sofa-vang"),
    card(hidden),
    card(onSale),
    paragraph("Đoạn cuối sau các món."),
  ])
  for (let number = 1; number <= 12; number += 1) {
    // oxlint-disable-next-line no-await-in-loop -- the newest article comes first
    await add(`bai-${number}`, `Bài số ${number}`, [paragraph("Nội dung")])
  }
  await add(draftArticle, "Bài còn nháp", [paragraph("Nội dung nháp")], false)
  await add(hiddenArticle, "Bài đã ẩn", [paragraph("Nội dung ẩn")])
  await to.$client.query("update post set hidden_at = now() where slug = $1", [
    hiddenArticle,
  ])
}

async function addMoreGoods(to: Db, kinds: { id: number; slug: string }[]) {
  const idOf = (slug: string) => {
    const id = kinds.find((row) => row.slug === slug)?.id
    if (id === undefined) throw new Error(`no kind ${slug}`)
    return id
  }
  const photoId = await store(to, "c-sofa-vang")
  const plain = (
    name: string,
    colour: string | null
  ): Product["photos"][number] => ({
    photoId,
    colour,
    role: "main",
    alt: name,
    focusX: 50,
    focusY: 50,
    box: { x: 0, y: 0, width: 1000, height: 1000 },
  })
  const common = {
    description: "",
    material: "Vải",
    specs: [],
    customSize: false,
    bestSeller: false,
    wide: false,
    hanging: false,
    tileScale: 100,
  }
  const products = [
    ...coloured.map(({ slug, name, offers }) => ({
      slug,
      name,
      categoryId: idOf("sofa"),
      colours: offers.map(([colour]) => colours[colour]),
      sizes: [
        { name: "Nhỏ", width: 160, depth: 80, height: 75 },
        { name: "Lớn", width: 220, depth: 90, height: 75 },
      ],
      variants: offers.flatMap(([colour, price, soldOut]) =>
        ["Nhỏ", "Lớn"].map((size) => ({
          colour,
          size,
          price,
          stock: { state: soldOut ? "sold-out" : "in-stock" } as const,
        }))
      ),
      photos: offers.map(([colour]) => plain(`${name} ${colour}`, colour)),
    })),
    ...[...stools, comesAndGoes, cheaper].map(({ slug, name }) => ({
      slug,
      name,
      categoryId: idOf("khac"),
      colours: [],
      sizes: [{ name: "Tiêu chuẩn", width: 40, depth: 40, height: 45 }],
      variants: [
        {
          colour: null,
          size: "Tiêu chuẩn",
          price: million,
          stock: { state: "in-stock" } as const,
        },
      ],
      photos: [plain(name, null)],
    })),
  ]
  for (const values of products) {
    // oxlint-disable-next-line no-await-in-loop -- the order of the goods is the order in the shop
    const saved = await createProduct(
      to,
      { ...common, ...values },
      { userId: null, publish: true }
    )
    if (typeof saved === "string") throw new Error(`${values.slug}: ${saved}`)
  }
}

export const setHidden = (slug: string, isHidden: boolean) =>
  db.$client.query("update product set hidden_at = $1 where slug = $2", [
    isHidden ? new Date() : null,
    slug,
  ])

export async function startSale(slug: string, percent: number) {
  const [sale] = await db
    .insert(promotion)
    .values({
      name: "Giảm",
      percent,
      startsOn: "2020-01-01",
      endsOn: "2099-12-31",
    })
    .returning({ id: promotion.id })
  if (!sale) throw new Error(`no sale for ${slug}`)
  await db.$client.query(
    "insert into promotion_product (promotion_id, product_id) select $1, id from product where slug = $2",
    [sale.id, slug]
  )
  return async () => {
    await db.$client.query(
      "delete from promotion_product where promotion_id = $1",
      [sale.id]
    )
  }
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
