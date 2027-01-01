import { pickVariant } from "@workspace/db/shop"
import type {
  ShopPhoto,
  ShopProduct,
  ShopVariant,
  Stock,
} from "@workspace/db/shop"

import { largePhoto, shareImage } from "@/lib/photo"
import { type Facts, breadcrumbs, titled } from "@/lib/seo"
import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"
import { pageOf } from "./view"

const availability: Record<Stock, string> = {
  "in-stock": "InStock",
  "made-to-order": "MadeToOrder",
  "sold-out": "SoldOut",
}

function describe(product: ShopProduct) {
  const written = product.description.replaceAll(/\s+/g, " ").trim()
  if (written) return written
  const { name, material, colours } = product
  const facts = [
    insideSentence(material),
    m.fact_size(pickVariant(product, {}).size),
  ]
  return colours.length > 1
    ? m.seo_product_description({
        name,
        facts: [...facts, m.fact_colours({ count: colours.length })].join(", "),
      })
    : m.seo_product_description_one_colour({ name, facts: facts.join(", ") })
}

const idIn = (items: { id: number }[], id: number | null) =>
  items.length > 1 && id !== null ? String(id) : undefined

const offer = ({ price, stock }: ShopVariant, url: string) => ({
  "@type": "Offer",
  price,
  priceCurrency: "VND",
  availability: `https://schema.org/${availability[stock]}`,
  url,
})

function offersOf(product: ShopProduct, origin: string): Facts {
  const { code, name, material, colours, sizes, variants } = product
  const page = origin + pageOf(product.slug)
  const addressOf = (photo: ShopPhoto) => origin + largePhoto(photo)
  const common = {
    name,
    description: describe(product),
    url: page,
    material,
    image: product.photos.map(addressOf),
  }
  const [only] = variants
  if (only && variants.length === 1) {
    const offers = offer(only, page)
    return { "@type": "Product", ...common, sku: code, offers }
  }
  return {
    "@type": "ProductGroup",
    ...common,
    productGroupID: code,
    variesBy: [
      ...(colours.length > 1 ? ["https://schema.org/color"] : []),
      ...(sizes.length > 1 ? ["https://schema.org/size"] : []),
    ],
    hasVariant: variants.map((variant) => {
      const { colour, size, photos } = pickVariant(product, {
        colour: variant.colourId ?? undefined,
        size: variant.sizeId,
      })
      const mau = idIn(colours, variant.colourId)
      const co = idIn(sizes, variant.sizeId)
      const choice = new URLSearchParams(
        Object.entries({ mau, co }).flatMap(([key, id]) =>
          id ? [[key, id]] : []
        )
      )
      return {
        "@type": "Product",
        sku: `${code}-${variant.id}`,
        name: [name, mau && colour?.name, co && size.name]
          .filter(Boolean)
          .join(", "),
        color: colour?.name,
        size: size.name,
        image: photos.slice(0, 1).map(addressOf),
        offers: offer(variant, `${page}?${choice}`),
      }
    }),
  }
}

export function describeProduct(product: ShopProduct, origin: string) {
  const { name, material, category, kindName, sharePath } = product
  const path = pageOf(product.slug)
  return {
    path,
    title: titled(
      m.seo_product_title({ name, material: insideSentence(material) })
    ),
    description: describe(product),
    image: sharePath ? shareImage(sharePath, name) : undefined,
    facts: [
      offersOf(product, origin),
      breadcrumbs(
        { name: kindName, path: `/danh-muc/${category.slug}` },
        { name, path }
      ),
    ],
  }
}
