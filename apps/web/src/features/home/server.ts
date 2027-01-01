import { orUnavailable } from "@workspace/auth/unavailable"
import { shared } from "@workspace/core/request/shared"
import { db } from "@workspace/db/instance"
import {
  listHomeCandidates,
  listProductIdsInRooms,
  listProducts,
  listShowrooms,
} from "@workspace/db/shop-reader"

import { sharedDataSeconds } from "@/env.server"
import type { PublicPage } from "@/lib/seo"
import { readShopSettings } from "@/lib/settings.server"
import { shopFacts } from "@/lib/shop-facts"
import { m } from "@/paraglide/messages"
import { pickBest, pickHeroes, pickLead } from "./picks"

const onSale = 3

const read = () =>
  orUnavailable(async () => {
    const now = new Date()
    const [{ seller }, goods, best, sale, inRooms, showrooms] =
      await Promise.all([
        readShopSettings(),
        listHomeCandidates(db, now),
        listProducts(db, { bestSeller: true, page: 1 }, now),
        listProducts(db, { onSale: true, sort: "giam-sau", page: 1 }, now),
        listProductIdsInRooms(db),
        listShowrooms(db),
      ])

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
      page: {
        path: "/",
        title: m.seo_home_title(),
        description: m.seo_home_description(),
        facts: shopFacts(seller.phone),
      } satisfies PublicPage,
    }
  })

export const readHome = shared(read, sharedDataSeconds)
