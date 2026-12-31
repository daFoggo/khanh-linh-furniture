import {
  type Hue,
  pageSize,
  type PriceRange,
  type ShopFilter,
} from "@workspace/db/shop"

import { parsePrice, priceParam } from "./price"
import type { ListSearch } from "./address"
import type { ProductsInput } from "./schemas"

export type Choice<Value extends string = string> = {
  value: Value
  isChosen: boolean
  isLocked: boolean
}
type Found = {
  total: number
  unfiltered: number
  hues: { hue: Hue; count: number }[]
  prices: { range: PriceRange; count: number }[]
}

const fewestToFilter = 5

export function toFilter({
  loai,
  q,
  mau,
  gia,
  xep,
  trang,
}: ProductsInput): ShopFilter {
  const price = gia === undefined ? undefined : parsePrice(gia)
  return {
    page: trang,
    ...(loai === "ban-chay" && { bestSeller: true as const }),
    ...(loai === "dang-giam" && { onSale: true as const }),
    ...(loai !== undefined && !isCollection(loai) && { category: loai }),
    ...(q !== undefined && { q: String(q) }),
    ...(mau && { hue: mau }),
    ...(price && { price }),
    ...(xep && { sort: xep }),
  }
}

export const isCollection = (loai: string) =>
  loai === "ban-chay" || loai === "dang-giam"

function toChoices<Value extends string>(
  options: { value: Value; count: number }[],
  chosen: Value | undefined,
  isShort: boolean
): Choice<Value>[] {
  const choices = options.map(({ value, count }) => ({
    value,
    isChosen: value === chosen,
    isLocked: count === 0 && value !== chosen,
  }))
  return isShort || choices.length < 2
    ? choices.filter(({ isChosen }) => isChosen)
    : choices
}

export function choicesOf(search: ListSearch, found: Found) {
  const isShort = found.unfiltered < fewestToFilter
  const hues = found.hues.map(({ hue, count }) => ({ value: hue, count }))
  if (search.mau && !hues.some(({ value }) => value === search.mau))
    hues.push({ value: search.mau, count: found.total })

  const chosen = search.gia === undefined ? undefined : parsePrice(search.gia)
  const chosenPrice = chosen && priceParam(chosen)
  const ranges = found.prices.map(({ range, count }) => ({
    value: priceParam(range),
    from: range.from,
    count,
  }))
  if (chosen && !ranges.some(({ value }) => value === chosenPrice))
    ranges.push({
      value: priceParam(chosen),
      from: chosen.from,
      count: found.total,
    })

  return {
    hues: toChoices(hues, search.mau, isShort),
    prices: toChoices(
      ranges.toSorted((a, b) => a.from - b.from),
      chosenPrice,
      isShort
    ),
  }
}

export const hasFilter = ({ mau, gia }: ListSearch) =>
  mau !== undefined || gia !== undefined

export function canonicalPath(path: `/${string}`, search: ListSearch) {
  const isPlain = !hasFilter(search) && search.xep === undefined
  return isPlain && search.trang > 1
    ? (`${path}?trang=${search.trang}` as const)
    : path
}

export const lastPage = (total: number) =>
  Math.max(1, Math.ceil(total / pageSize))

export function pagesAround(page: number, last: number) {
  const shown = Array.from({ length: last }, (_, index) => index + 1).filter(
    (one) => one === 1 || one === last || Math.abs(one - page) <= 1
  )
  return shown.flatMap((one, index) => {
    const before = shown[index - 1]
    return before !== undefined && one - before > 1 ? [null, one] : [one]
  })
}
