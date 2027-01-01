import { orUnavailable } from "@workspace/auth/unavailable"
import { shared } from "@workspace/core/request/shared"
import { db } from "@workspace/db/instance"
import { listProducts } from "@workspace/db/shop-reader"
import { listSitemap } from "@workspace/db/sitemap"

import { sharedDataSeconds } from "@/env.server"
import { readShopSettings } from "./settings.server"

const read = () =>
  orUnavailable(async () => {
    const now = new Date()
    const [{ categories, rooms, products, posts }, best, sale] =
      await Promise.all([
        listSitemap(db),
        listProducts(db, { bestSeller: true, page: 1 }, now),
        listProducts(db, { onSale: true, page: 1 }, now),
        readShopSettings(),
      ])
    const kinds = [
      ...categories,
      ...(best.total > 0 ? ["ban-chay"] : []),
      ...(sale.total > 0 ? ["dang-giam"] : []),
    ]
    return [
      "",
      "danh-muc",
      "ho-tro",
      "bai-viet",
      ...kinds.map((kind) => `danh-muc/${kind}`),
      ...rooms.map((slug) => `theo-phong/${slug}`),
      ...products.map((slug) => `san-pham/${slug}`),
      ...posts.map((slug) => `bai-viet/${slug}`),
    ]
  })

export const readSitemap = shared(read, sharedDataSeconds)
