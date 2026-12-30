import { notFound } from "@tanstack/react-router"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { arrival } from "@workspace/db/opening"
import { listShowrooms, readShopProduct } from "@workspace/db/shop-reader"

import { env } from "@/env"
import { siteUrl } from "@/lib/seo"
import { readShopSettings } from "@/lib/settings.server"
import { m } from "@/paraglide/messages"
import { describeProduct } from "./view"

export const readProductPage = (slug: string) =>
  orUnavailable(async () => {
    const now = new Date()
    const [product, { policy, seller }, showrooms] = await Promise.all([
      readShopProduct(db, slug, now),
      readShopSettings(),
      listShowrooms(db),
    ])
    if (!product) throw notFound()
    const { size, ...seen } = describeProduct(
      product,
      siteUrl("/").slice(0, -1)
    )
    return {
      product,
      page: {
        ...seen,
        title: m.product_page_title({
          name: product.name,
          shop: env.VITE_APP_TITLE,
        }),
        description: m.product_page_description({
          name: product.name,
          material: product.material,
          size: m.product_size(size),
        }),
      },
      terms: {
        zalo: seller.zalo,
        arrival: arrival(now, policy),
        depositPercent: policy.depositPercent,
        freeShippingFrom: policy.freeShippingFrom,
        shippingFee: policy.shippingFee,
        returnDays: policy.returnDays,
        frameWarrantyMonths: policy.frameWarrantyMonths,
        otherWarrantyMonths: policy.otherWarrantyMonths,
      },
      showrooms: showrooms.map(({ name }) => name),
    }
  })
