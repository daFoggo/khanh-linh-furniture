import { type Hue, hues } from "@workspace/db/shop"
import type { SearchSchemaInput } from "@tanstack/react-router"

import { readPage } from "@/lib/pages"
import { parsePrice } from "./price"

export const orders = ["gia-tang", "gia-giam"] as const
export type ListSearch = {
  mau?: Hue
  gia?: string
  xep?: (typeof orders)[number]
  trang: number
}
export type Words = string | number | boolean

const isWords = (value: unknown): value is Words =>
  ["string", "number", "boolean"].includes(typeof value)

export const firstPage = { trang: 1 }
export const noWords = { q: "", ...firstPage }

export function readListSearch({
  mau,
  gia,
  xep,
  trang,
}: Partial<ListSearch> & SearchSchemaInput): ListSearch {
  const hue = hues.find((one) => one === mau)
  const order = orders.find((one) => one === xep)
  const price =
    typeof gia === "string" && parsePrice(gia) !== undefined ? gia : undefined
  return {
    mau: hue,
    gia: price,
    xep: order,
    trang: readPage(trang),
  }
}

export const readSearchPage = ({
  q,
  ...rest
}: Partial<ListSearch> & { q?: Words } & SearchSchemaInput): ListSearch & {
  q: Words
} => ({ q: isWords(q) ? q : "", ...readListSearch(rest) })

export const hasFilter = ({ mau, gia }: ListSearch) =>
  mau !== undefined || gia !== undefined

export function canonicalPath(path: `/${string}`, search: ListSearch) {
  const isPlain = !hasFilter(search) && search.xep === undefined
  return isPlain && search.trang > 1
    ? (`${path}?trang=${search.trang}` as const)
    : path
}
