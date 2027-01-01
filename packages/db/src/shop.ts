import { money } from "./marks.ts"
import type { SharePath } from "./photo-sizes.ts"
import type { Box, Product } from "./product.ts"

export const pageSize = 24
export const maxCardIds = 200
export const maxCartItems = 50

export const hues = ["nau", "xam", "kem", "den", "xanh", "vang"] as const
export const productCode = (id: number) => `KL-${String(id).padStart(4, "0")}`

export type Hue = (typeof hues)[number]
export type Stock = Product["variants"][number]["stock"]["state"]
export type PriceRange = { from: number; to?: number }
export type ShopFilter = {
  category?: string
  bestSeller?: true
  onSale?: true
  hue?: Hue
  price?: PriceRange
  q?: string
  sort?: "gia-tang" | "gia-giam" | "giam-sau"
  page: number
}

export type ShopPhoto = {
  id: string
  width: number
  height: number
  transparent: boolean
  colourId: number | null
  role: "main" | "extra"
  alt: string
  focusX: number
  focusY: number
  box: Box | null
}
export type ShopColour = {
  id: number
  name: string
  hex: string
  photo: ShopPhoto | null
}
type ShopPrice = { price: number; oldPrice?: number; percent?: number }
export type ShopCard = ShopPrice & {
  id: number
  slug: string
  name: string
  material: string
  category: { slug: string; tint: string | null }
  wide: boolean
  hanging: boolean
  tileScale: number
  photo: ShopPhoto | null
  scene?: ShopPhoto
  colours: ShopColour[]
  openingColourId: number | null
  isFrom: boolean
  isSoldOut: boolean
}
export type ShopSize = {
  id: number
  name: string
  width: number
  depth: number
  height: number
}
export type ShopVariant = ShopPrice & {
  id: number
  colourId: number | null
  sizeId: number
  stock: Stock
  leadDays?: { min: number; max: number }
}
export type ShopProduct = ShopCard & {
  code: string
  kindName: string
  description: string
  specs: Product["specs"]
  customSize: boolean
  sizes: ShopSize[]
  photos: ShopPhoto[]
  variants: ShopVariant[]
  related: ShopCard[]
  kindTotal: number
  sharePath: SharePath | null
}
export type ShopCartProduct = {
  id: number
  code: string
  slug: string
  name: string
  material: string
  category: { slug: string; tint: string | null }
  hanging: boolean
  tileScale: number
  colours: { id: number; name: string; hex: string }[]
  sizes: ShopSize[]
  variants: ShopVariant[]
  photos: ShopPhoto[]
}

export const inRange = (price: number, { from, to = Infinity }: PriceRange) =>
  price >= from && price < to

function round(value: number, digits: number) {
  const step = 10 ** (Math.floor(Math.log10(value)) + 1 - digits)
  return Math.round(value / step) * step
}

export function priceRanges(prices: number[]): PriceRange[] {
  const sorted = [...new Set(prices)].toSorted((a, b) => a - b)
  const quarters = [1, 2, 3].flatMap(
    (part) => sorted[Math.floor((sorted.length * part) / 4)] ?? []
  )
  for (const digits of [1, 2]) {
    const cuts: number[] = []
    for (const cut of quarters.map((price) => round(price, digits))) {
      const from = cuts.at(-1) ?? 0
      if (
        prices.some((price) => inRange(price, { from, to: cut })) &&
        prices.some((price) => price >= cut)
      )
        cuts.push(cut)
    }
    if (cuts.length > 0)
      return [0, ...cuts].map((from, index) => {
        const to = cuts[index]
        return to === undefined ? { from } : { from, to }
      })
  }
  return []
}

const narrow = (list: ShopVariant[], fits: (variant: ShopVariant) => boolean) =>
  list.some(fits) ? list.filter(fits) : list

export function mainPhoto<Photo extends Pick<ShopPhoto, "role" | "colourId">>(
  photos: Photo[],
  colourId: number | null
) {
  const mains = photos.filter(({ role }) => role === "main")
  return (
    mains.find((photo) => photo.colourId === colourId) ??
    mains.find((photo) => photo.colourId === null) ??
    mains[0]
  )
}

const largeEnough = 1200

export function scenePhoto<
  Photo extends Pick<
    ShopPhoto,
    "role" | "colourId" | "box" | "transparent" | "width"
  >,
>(photos: Photo[], main: Photo | undefined) {
  if (!main || main.box || main.transparent) return undefined
  return photos.find(
    (photo) =>
      photo.role === "extra" &&
      !photo.box &&
      !photo.transparent &&
      photo.width >= largeEnough &&
      (photo.colourId === null || photo.colourId === main.colourId)
  )
}

export function pickVariant(
  product: Pick<ShopProduct, "colours" | "sizes" | "variants" | "photos">,
  choice: { colour?: number; size?: number }
) {
  const ofColour = narrow(
    product.variants,
    ({ colourId }) => colourId === choice.colour
  )
  const fitting = narrow(ofColour, ({ sizeId }) => sizeId === choice.size)
  const variant =
    fitting.find(({ stock }) => stock !== "sold-out") ?? fitting[0]
  const size = product.sizes.find(({ id }) => id === variant?.sizeId)
  if (!variant || !size) throw new Error("a product without a variant")

  const { colourId } = variant
  const main = mainPhoto(product.photos, colourId)
  const extras = product.photos.filter(
    (photo) =>
      photo.role === "extra" &&
      (photo.colourId === null || photo.colourId === colourId)
  )
  return {
    variant,
    colour: product.colours.find(({ id }) => id === colourId),
    size,
    sizes: product.sizes.map((item) => ({
      ...item,
      isSold: product.variants.some(
        (other) => other.colourId === colourId && other.sizeId === item.id
      ),
    })),
    photos: main ? [main, ...extras] : extras,
  }
}

export const zaloText = (
  item: Pick<ShopCard, "id" | "name" | "price"> & {
    isFrom?: boolean
    colour?: string
    size?: string
  },
  url: string
) =>
  [
    item.name,
    `Mã: ${productCode(item.id)}`,
    ...(item.colour ? [`Màu: ${item.colour}`] : []),
    ...(item.size ? [`Cỡ: ${item.size}`] : []),
    `Giá: ${item.isFrom ? "Từ " : ""}${money(item.price)}`,
    url,
  ].join("\n")
