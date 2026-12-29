import { orUnavailable } from "@workspace/auth/unavailable"
import { ApiError } from "@workspace/core/errors/api-error"
import { db } from "@workspace/db/instance"
import { readSettings } from "@workspace/db/settings-reader"
import { listCategories, listProducts } from "@workspace/db/shop-reader"
import { z } from "zod/mini"

const shape = z.enum([
  "circle",
  "cookie4",
  "cookie6",
  "cookie9",
  "cookie12",
  "sunny",
  "clover",
  "flower",
  "pentagon",
  "gem",
])
const tone = z.enum(["sky", "blush", "butter", "leaf"])

const known = <T>(schema: z.ZodMiniType<T>, value: string | null) =>
  schema.safeParse(value).data

export const readShell = () =>
  orUnavailable(async () => {
    const [settings, categories, best] = await Promise.all([
      readSettings(db),
      listCategories(db),
      listProducts(db, { bestSeller: true, page: 1 }, new Date()),
    ])
    if (!settings) throw new ApiError(503, { code: "not-open" })

    const kinds = categories
      .filter(({ count }) => count > 0)
      .map(({ slug, name, photo, ...category }) => ({
        slug,
        name,
        photo,
        tone: known(tone, category.tint),
        shape: known(shape, category.shape),
        activeShape: known(shape, category.shapeActive),
      }))
    const used = new Set(kinds.map(({ photo }) => photo?.id))
    const bestPhoto = best.items.find(
      ({ photo }) => photo?.box && !used.has(photo.id)
    )?.photo
    return {
      seller: settings.seller,
      freeShippingFrom: settings.policy.freeShippingFrom,
      kinds,
      bestSellers: {
        count: best.total,
        photo: bestPhoto
          ? {
              id: bestPhoto.id,
              width: bestPhoto.width,
              height: bestPhoto.height,
              box: bestPhoto.box,
            }
          : null,
      },
      productCount: categories.reduce((sum, { count }) => sum + count, 0),
    }
  })
