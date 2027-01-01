import { notFound } from "@tanstack/react-router"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { arrival } from "@workspace/db/opening"
import { listShowrooms, readShopProduct } from "@workspace/db/shop-reader"

import { siteUrl } from "@/lib/seo"
import { readShopSettings } from "@/lib/settings.server"
import { describeProduct } from "./facts"

export const readProductPage = (slug: string) =>
  orUnavailable(async () => {
    const now = new Date()
    const [product, { policy, seller }, showrooms] = await Promise.all([
      readShopProduct(db, slug, now),
      readShopSettings(),
      listShowrooms(db),
    ])
    if (!product) throw notFound()
    return {
      product,
      page: describeProduct(product, siteUrl("/").slice(0, -1)),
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
