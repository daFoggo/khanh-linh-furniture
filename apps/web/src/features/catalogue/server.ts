import { notFound } from "@tanstack/react-router"
import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import {
  listCategories,
  listProducts,
  listRooms,
} from "@workspace/db/shop-reader"

import { isCollection, toFilter } from "./filters"
import type { ProductsInput } from "./schemas"
import { describeCatalogue } from "./titles"

const bestSellersShown = 4

export async function readProducts(input: ProductsInput) {
  const { loai, q } = input
  const now = new Date()
  const found = await orUnavailable(async () => {
    const [products, kinds, rooms] = await Promise.all([
      listProducts(db, toFilter(input), now),
      loai === undefined || isCollection(loai) ? undefined : listCategories(db),
      q === undefined ? listRooms(db) : [],
    ])
    const isLost = q !== undefined && products.unfiltered === 0
    const best = isLost
      ? await listProducts(db, { bestSeller: true, page: 1 }, now)
      : undefined
    return {
      ...products,
      rooms,
      bestSellers: best?.items.slice(0, bestSellersShown) ?? [],
      isKind: kinds !== undefined,
      kind: kinds?.find(({ slug }) => slug === loai),
    }
  })
  const { isKind, kind, ...products } = found
  if (isKind && !kind) throw notFound()
  const { total } = products
  const kindName = kind?.name
  const { sharePath } = kind ?? {}
  return {
    ...products,
    kindName,
    page:
      q === undefined
        ? describeCatalogue(input, { total, kindName, sharePath })
        : null,
  }
}
