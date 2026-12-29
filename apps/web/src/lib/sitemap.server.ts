import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import { readSettings } from "@workspace/db/settings-reader"
import { listProducts, listSitemap } from "@workspace/db/shop-reader"

export const readSitemap = (now: Date) =>
  orUnavailable(async () => {
    const [settings, { categories, products, rooms }, best, sale] =
      await Promise.all([
        readSettings(db),
        listSitemap(db),
        listProducts(db, { bestSeller: true, page: 1 }, now),
        listProducts(db, { onSale: true, page: 1 }, now),
      ])
    if (!settings) throw new ApiError(503, { code: "not-open" })
    return [
      "",
      "danh-muc",
      ...(best.total > 0 ? ["danh-muc/ban-chay"] : []),
      ...(sale.total > 0 ? ["danh-muc/dang-giam"] : []),
      ...categories.map((slug) => `danh-muc/${slug}`),
      ...products.map((slug) => `san-pham/${slug}`),
      ...rooms.map((slug) => `theo-phong/${slug}`),
      "ho-tro",
    ]
  })
