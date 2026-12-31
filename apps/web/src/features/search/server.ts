import { orUnavailable } from "@workspace/auth/unavailable"
import { db } from "@workspace/db/instance"
import { listProducts } from "@workspace/db/shop-reader"

const mostSuggestions = 6

export async function readSuggestions(q: string) {
  const { items, total } = await orUnavailable(() =>
    listProducts(db, { q, page: 1 }, new Date())
  )
  return { items: items.slice(0, mostSuggestions), total }
}
