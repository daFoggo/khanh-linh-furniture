import { orUnavailable } from "@workspace/auth/unavailable"
import { shared } from "@workspace/core/request/shared"
import { db } from "@workspace/db/instance"
import { listProducts } from "@workspace/db/shop-reader"
import { listSitemap } from "@workspace/db/sitemap"

import { sharedDataSeconds } from "@/env.server"
import { largePhoto } from "./photo"
import { readShopSettings } from "./settings.server"

type Shown = Awaited<ReturnType<typeof listSitemap>>["products"][number]

const pageIn =
  (folder: `/${string}`) =>
  ({ slug, updatedAt, photos }: Shown) => ({
    path: `${folder}/${slug}` as const,
    updatedAt,
    photos: [...new Set(photos.map((photo) => largePhoto(photo)))],
  })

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
    const lists = [
      "/",
      "/danh-muc",
      "/ho-tro",
      "/bai-viet",
      ...kinds.map((kind) => `/danh-muc/${kind}` as const),
    ] as const
    return [
      ...lists.map((path) => ({ path, updatedAt: null, photos: [] })),
      ...rooms.map(pageIn("/theo-phong")),
      ...products.map(pageIn("/san-pham")),
      ...posts.map(pageIn("/bai-viet")),
    ]
  })

export const readSitemap = shared(read, sharedDataSeconds)
