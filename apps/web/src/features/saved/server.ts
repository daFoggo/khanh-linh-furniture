import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { listProductsById, listSizes } from "@workspace/db/shop-reader"

export const readSavedProducts = (ids: number[]) =>
  orUnavailable(async () => {
    const [products, sizes] = await Promise.all([
      listProductsById(db, ids, new Date()),
      listSizes(db, ids),
    ])
    return { products, sizes }
  })
