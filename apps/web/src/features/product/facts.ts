import { pickVariant } from "@workspace/db/shop"
import type { ShopProduct, Stock } from "@workspace/db/shop"

import { env } from "@/env"
import { sharedPhoto } from "@/lib/photo"
import { m } from "@/paraglide/messages"
import { pageOf } from "./view"

const availability: Record<Stock, string> = {
  "in-stock": "InStock",
  "made-to-order": "MadeToOrder",
  "sold-out": "SoldOut",
}

export function describeProduct(product: ShopProduct, origin: string) {
  const { name, material } = product
  const { variant, size, photos } = pickVariant(product, {})
  const path = pageOf(product.slug)
  const image = photos[0] && sharedPhoto(photos[0])
  return {
    path,
    title: m.seo_title({ title: name, shop: env.VITE_APP_TITLE }),
    description: m.product_page_description({
      name,
      material,
      size: m.product_size(size),
    }),
    image,
    facts: [
      {
        "@type": "Product",
        name,
        sku: product.code,
        material,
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
    ],
  }
}
