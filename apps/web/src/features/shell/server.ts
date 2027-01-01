import { orUnavailable } from "@workspace/auth/unavailable"
import { shared } from "@workspace/core/request/shared"
import { db } from "@workspace/db/instance"
import { listCategories, listProducts } from "@workspace/db/shop-reader"
import { z } from "zod/mini"

import { sharedDataSeconds } from "@/env.server"
import { readShopSettings } from "@/lib/settings.server"
import { pickBestPhoto } from "./best-photo"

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

const read = () =>
  orUnavailable(async () => {
    const [settings, categories, best] = await Promise.all([
      readShopSettings(),
      listCategories(db),
      listProducts(db, { bestSeller: true, page: 1 }, new Date()),
    ])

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
    const bestPhoto = pickBestPhoto(
      best.items,
      kinds.filter((kind) => kind.shape)
    )
    return {
      seller: settings.seller,
      policy: settings.policy,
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

export const readShell = shared(read, sharedDataSeconds)
