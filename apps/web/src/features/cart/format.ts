import { money } from "@workspace/db/marks"
import {
  mainPhoto,
  type ShopCartProduct,
  type ShopPhoto,
  type ShopSize,
  type ShopVariant,
} from "@workspace/db/shop"

import type { CartItem } from "@/lib/cart"

export type ResolvedCartLine = {
  item: CartItem
  product: ShopCartProduct
  variant: ShopVariant
  colour: { id: number; name: string; hex: string } | undefined
  size: ShopSize
  photo: ShopPhoto | null
}

export function resolveCartVariant(
  product: ShopCartProduct,
  item: CartItem
): ResolvedCartLine | undefined {
  let matched: ShopVariant | undefined
  if (item.sizeId !== null) {
    matched = product.variants.find(
      (variant) =>
        variant.colourId === item.colourId && variant.sizeId === item.sizeId
    )
  } else {
    const byColour = product.variants.filter(
      (variant) => variant.colourId === item.colourId
    )
    const pool = byColour.length > 0 ? byColour : product.variants
    matched = pool.find((variant) => variant.stock !== "sold-out") ?? pool[0]
  }
  if (!matched) return undefined
  const size = product.sizes.find(({ id }) => id === matched.sizeId)
  if (!size) return undefined
  const colour = product.colours.find(({ id }) => id === matched.colourId)
  const photo = mainPhoto(product.photos, matched.colourId) ?? null
  return { item, product, variant: matched, colour, size, photo }
}

const maxZaloTextLength = 2500

export function formatCartZaloText(
  lines: ResolvedCartLine[],
  origin: string,
  summary: (count: number, amount: string) => string
) {
  const available = lines.filter((line) => line.variant.stock !== "sold-out")
  const totalCount = available.reduce((sum, { item }) => sum + item.quantity, 0)
  const totalAmount = available.reduce(
    (sum, { item, variant }) => sum + variant.price * item.quantity,
    0
  )
  const blocks = available.map(({ item, product, variant, colour, size }) => {
    const params = new URLSearchParams({
      ...(colour && product.colours.length > 1 && { mau: String(colour.id) }),
      ...(product.sizes.length > 1 && { co: String(size.id) }),
    }).toString()
    const url = `${origin}/san-pham/${product.slug}${params ? `?${params}` : ""}`
    return [
      `${product.name} (x${item.quantity})`,
      `Mã: ${product.code}`,
      ...(colour ? [`Màu: ${colour.name}`] : []),
      ...(product.sizes.length > 1 ? [`Cỡ: ${size.name}`] : []),
      `Giá: ${money(variant.price)} × ${item.quantity} = ${money(variant.price * item.quantity)}`,
      url,
    ].join("\n")
  })
  const footer = summary(totalCount, money(totalAmount))
  const full = [...blocks, footer].join("\n\n")
  if (full.length <= maxZaloTextLength) return full
  const compact = available.map(
    ({ item, product, variant, colour, size }) =>
      `${product.code} · ${product.name}${colour ? ` (${colour.name})` : ""}${product.sizes.length > 1 ? ` ${size.name}` : ""} × ${item.quantity} = ${money(variant.price * item.quantity)}`
  )
  return [...compact, "", footer].join("\n")
}
