import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import {
  listCategories,
  listProductIdsInRooms,
  listProducts,
  listShowrooms,
} from "@workspace/db/shop-reader"

import { pickBest, pickHeroes, pickLead } from "./picks"

const onSale = 3

export const readHome = () =>
  orUnavailable(async () => {
    const now = new Date()
    const [kinds, best, sale, inRooms, showrooms] = await Promise.all([
      listCategories(db),
      listProducts(db, { bestSeller: true, page: 1 }, now),
      listProducts(db, { onSale: true, sort: "giam-sau", page: 1 }, now),
      listProductIdsInRooms(db),
      listShowrooms(db),
    ])
    const shelves = await Promise.all(
      kinds
        .filter(({ count }) => count > 0)
        .map(({ slug }) => listProducts(db, { category: slug, page: 1 }, now))
    )
    const goods = shelves.flatMap(({ items }) => items)

    const cheapest = sale.items
      .filter(({ isSoldOut }) => !isSoldOut)
      .slice(0, onSale)
    const lead = pickLead(goods, new Set(inRooms))
    const shown = new Set([lead, ...cheapest].map((card) => card?.id))
    const free = goods.filter(({ id }) => !shown.has(id))
    const isBest = new Set(best.items.map(({ id }) => id))
    const heroes = pickHeroes([
      ...free.filter(({ id }) => !isBest.has(id)),
      ...free.filter(({ id }) => isBest.has(id)),
    ])
    const onTop = new Set([lead, ...heroes].map((card) => card?.id))
    return {
      lead: lead ?? null,
      heroes,
      best: pickBest(best.items.filter(({ id }) => !onTop.has(id))),
      sale: { items: cheapest, total: sale.total },
      showrooms: showrooms.map(({ name }) => name),
    }
  })
