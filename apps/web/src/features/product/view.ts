import { pickVariant } from "@workspace/db/shop"
import type {
  ShopCard,
  ShopPhoto,
  ShopProduct,
  Stock,
} from "@workspace/db/shop"

import { sharedPhoto } from "@/lib/photo"

export type Choice = { colour?: number; size?: number }

export const pageOf = (slug: string) => `/san-pham/${slug}` as const

export const pick = (product: ShopProduct, choice: Choice) => {
  const { variant, colour, size, sizes } = pickVariant(product, choice)
  return { variant, colour, size, sizes }
}
export type Picked = ReturnType<typeof pick>

export const priceOf = ({ variant }: Picked) => ({
  price: variant.price,
  oldPrice: variant.oldPrice,
  isSoldOut: variant.stock === "sold-out",
})

export const percentOf = ({ variant }: Picked) =>
  variant.stock === "sold-out" ? undefined : variant.percent

export const shownColour = ({ colours, photo }: ShopCard) =>
  colours.length > 1 ? (photo?.colourId ?? undefined) : undefined

export const chosenNames = (
  { colours, sizes }: Pick<ShopProduct, "colours" | "sizes">,
  { colour, size }: Pick<Picked, "colour" | "size">
) => [
  ...(colours.length > 1 && colour ? [colour.name] : []),
  ...(sizes.length > 1 ? [size.name] : []),
]

const whole = { x: 0, y: 0, width: 1000, height: 1000 }

const isOnStage = ({ role, box }: ShopPhoto) => role === "main" || box !== null

const standing = (photo: ShopPhoto): ShopPhoto =>
  photo.transparent && !photo.box ? { ...photo, box: whole } : photo

export function splitPhotos(product: ShopProduct, colour: number | undefined) {
  const photos = pickVariant(product, { colour }).photos.map(standing)
  return {
    stage: photos.filter(isOnStage),
    scenes: photos.filter((photo) => !isOnStage(photo)),
  }
}

export const isInFirstColour = (
  { colours }: Pick<ShopProduct, "colours">,
  { role, colourId }: ShopPhoto,
  shown: number | undefined
) =>
  role === "extra" &&
  colourId === null &&
  colours.length > 1 &&
  colours[0]?.id !== shown

export function captionOf(
  { name }: Pick<ShopProduct, "name">,
  { alt }: Pick<ShopPhoto, "alt">
) {
  const own = alt.startsWith(`${name}, `) ? alt.slice(name.length + 2) : alt
  return own.charAt(0).toUpperCase() + own.slice(1)
}

const material = /^(?:vải|da|nhung|gỗ|vân gỗ|kim loại|kính|mây)(?:\s|$)/i

export const isSample = (caption: string) => material.test(caption)

export function changeColour(
  product: ShopProduct,
  before: Choice,
  colour: number
) {
  const { size } = pick(product, { ...before, colour })
  const old = product.sizes.find(({ id }) => id === before.size)
  return {
    choice: { colour, size: size.id },
    lostSize: old && old.id !== size.id ? old.name : undefined,
  }
}

const availability: Record<Stock, string> = {
  "in-stock": "InStock",
  "made-to-order": "MadeToOrder",
  "sold-out": "SoldOut",
}

export function describeProduct(product: ShopProduct, origin: string) {
  const { variant, size, photos } = pickVariant(product, {})
  const path = pageOf(product.slug)
  const image = photos[0] && sharedPhoto(photos[0])
  return {
    path,
    size,
    image,
    facts: {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      sku: product.code,
      material: product.material,
      ...(product.description && { description: product.description }),
      ...(image && { image: [origin + image.path] }),
      offers: {
        "@type": "Offer",
        price: variant.price,
        priceCurrency: "VND",
        availability: `https://schema.org/${availability[variant.stock]}`,
        url: origin + path,
      },
    },
  }
}
