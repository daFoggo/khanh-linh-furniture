import type { Db } from "@workspace/db/client"
import { createProduct } from "@workspace/db/products"
import { category, promotion, promotionProduct } from "@workspace/db/schema"

type NewProduct = Parameters<typeof createProduct>[1]
type Photo = NewProduct["photos"][number]

export const sofa = "sofa-nhieu-co"
export const soldOut = "ghe-tam-het"
export const onSale = "ghe-dang-giam"
export const longName = "ten-rat-dai"
export const hidden = "mon-da-an"

const inStock = { state: "in-stock" } as const
const toOrder = { state: "made-to-order", minDays: 15, maxDays: 20 } as const
const only = "Tiêu chuẩn"
const [yellow, black, blue] = ["Vàng", "Đen", "Xanh"] as const
const whole = { x: 0, y: 0, width: 1000, height: 1000 }

export async function addProducts(
  db: Db,
  store: (file: string) => Promise<string>
) {
  const kinds = await db.select().from(category)
  const photo = async (
    file: string,
    values: Partial<Photo> = {}
  ): Promise<Photo> => ({
    photoId: await store(file),
    colour: null,
    role: "extra",
    alt: file,
    focusX: 50,
    focusY: 50,
    box: file.startsWith("c-") ? whole : null,
    ...values,
  })
  const add = async (
    slug: string,
    kind: string,
    values: Pick<NewProduct, "name" | "variants" | "photos"> &
      Partial<NewProduct>
  ) => {
    const saved = await createProduct(
      db,
      {
        slug,
        categoryId: kinds.find((row) => row.slug === kind)?.id ?? 0,
        material: "Gỗ",
        description: "",
        specs: [],
        customSize: false,
        bestSeller: false,
        wide: false,
        hanging: false,
        tileScale: 100,
        colours: [],
        sizes: [{ name: only, width: 80, depth: 80, height: 80 }],
        ...values,
      },
      { userId: null, publish: true, allowOpaqueMain: true }
    )
    if (typeof saved === "string") throw new Error(`${slug}: ${saved}`)
    return saved
  }
  const oneSize = (price: number) => [
    { colour: null, size: only, price, stock: inStock },
  ]

  await add(sofa, "ban", {
    name: "Sofa Nhiều Cỡ",
    description: "Đệm hai lớp.",
    specs: [{ label: "Tải trọng", value: "300 kg" }],
    colours: [
      { name: yellow, hex: "#e0a526", hue: "vang" },
      { name: black, hex: "#222222", hue: "den" },
      { name: blue, hex: "#2b5c8a", hue: "xanh" },
    ],
    sizes: [
      { name: "1m8", width: 180, depth: 90, height: 80 },
      { name: "2m2", width: 220, depth: 90, height: 80 },
    ],
    variants: [
      { colour: yellow, size: "1m8", price: 4_000_000, stock: inStock },
      { colour: yellow, size: "2m2", price: 12_000_000, stock: inStock },
      { colour: black, size: "1m8", price: 10_500_000, stock: toOrder },
      {
        colour: black,
        size: "2m2",
        price: 12_500_000,
        stock: { state: "sold-out" },
      },
      { colour: blue, size: "2m2", price: 13_000_000, stock: inStock },
    ],
    photos: [
      await photo("c-sofa-vang", { role: "main", colour: yellow, alt: yellow }),
      await photo("c-ghe-den", { role: "main", colour: black, alt: black }),
      await photo("c-den-xanh", { role: "main", colour: blue, alt: blue }),
      await photo("c-tab", { alt: "Góc nghiêng" }),
      await photo("s-goc-doc-sach", { alt: "Trong phòng" }),
      await photo("s-phong-khach-xanh", { alt: "Phòng xanh", colour: blue }),
    ],
  })
  const goneStock = await add(soldOut, "ghe", {
    name: "Ghế Tạm Hết",
    colours: [{ name: "Cam", hex: "#d0642a", hue: "vang" }],
    variants: [
      {
        colour: "Cam",
        size: only,
        price: 2_490_000,
        stock: { state: "sold-out" },
      },
    ],
    photos: [await photo("c-ghe-nhung-cam", { role: "main", colour: "Cam" })],
  })
  const discounted = await add(onSale, "ghe", {
    name: "Ghế Đang Giảm",
    variants: oneSize(5_000_000),
    photos: [await photo("c-ghe-khung-go", { role: "main" })],
  })
  await add(longName, "ban", {
    name: "Bộ sofa góc chữ L kèm ghế thư giãn và bục gác chân bọc nhung Ý chống bám lông thú cưng Hoàng Hôn Trên Sông Hồng",
    variants: oneSize(1_289_000_000),
    photos: [await photo("s-goc-doc-sach", { role: "main" })],
  })
  const gone = await add(hidden, "sofa", {
    name: "Món Đã Ẩn",
    variants: oneSize(3_000_000),
    photos: [await photo("c-tab", { role: "main" })],
  })
  await db.$client.query("update product set hidden_at = now() where id = $1", [
    gone,
  ])

  const [sale] = await db
    .insert(promotion)
    .values({
      name: "Giảm giá thử",
      percent: 20,
      startsOn: "2020-01-01",
      endsOn: "2099-12-31",
    })
    .returning()
  if (!sale) throw new Error("no promotion")
  await db.insert(promotionProduct).values([
    { promotionId: sale.id, productId: discounted },
    { promotionId: sale.id, productId: goneStock },
  ])
}
