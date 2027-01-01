import { money } from "@workspace/db/marks"

import { insideSentence } from "@/lib/text"
import { m } from "@/paraglide/messages"
import { hasFilter } from "./address"
import type { ListSearch } from "./address"

const kindNamedOther = "khac"

const questions = new Map<string, readonly [() => string, () => string]>([
  ["sofa", [m.kind_sofa_question, m.kind_sofa_answer]],
  ["ghe", [m.kind_ghe_question, m.kind_ghe_answer]],
  ["ban", [m.kind_ban_question, m.kind_ban_answer]],
  ["giuong", [m.kind_giuong_question, m.kind_giuong_answer]],
  ["tu", [m.kind_tu_question, m.kind_tu_answer]],
  ["den", [m.kind_den_question, m.kind_den_answer]],
])

export const isPlainFirstPage = (search: ListSearch) =>
  search.trang === 1 && search.xep === undefined && !hasFilter(search)

export function kindSum(
  kind: { slug: string; name: string },
  count: number,
  prices: { lowest: number; highest: number }
) {
  const lowest = money(prices.lowest)
  const highest = money(prices.highest)
  const isOther = kind.slug === kindNamedOther
  const name = insideSentence(kind.name)
  if (lowest === highest)
    return isOther
      ? m.kind_khac_sum_one_price({ count, price: lowest })
      : m.kind_sum_one_price({ count, kind: name, price: lowest })
  return isOther
    ? m.kind_khac_sum({ count, lowest, highest })
    : m.kind_sum({ count, kind: name, lowest, highest })
}

export function kindQuestion(slug: string) {
  const texts = questions.get(slug)
  if (!texts) return undefined
  const [question, answer] = texts
  return { question: question(), answer: answer() }
}
